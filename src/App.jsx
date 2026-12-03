import { useEffect, useRef, useState } from 'react';
import CanvasWheel from './CanvasWheel.jsx';
import {
  DEFAULT_ACTIVITIES,
  fisherYatesShuffle,
  getIndexAtPointer,
  getRandomSpinTarget,
  randomInteger,
} from './wheelMath.js';
import { loadActivities, saveActivities } from './storage.js';
import { useSound } from './useSound.js';

const SPIN_DURATION = 5200;
const MAX_ACTIVITY_LENGTH = 28;

function SoundIcon({ enabled }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M4 10v4h4l5 4V6l-5 4H4Z" />
      {enabled ? (
        <>
          <path d="M16 9a5 5 0 0 1 0 6" />
          <path d="M18.5 6.5a8.5 8.5 0 0 1 0 11" />
        </>
      ) : (
        <>
          <path d="m17 9 5 6" />
          <path d="m22 9-5 6" />
        </>
      )}
    </svg>
  );
}

function SettingsIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M12 8.5a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7Z" />
      <path d="m19.4 15 .1.1 1.1.9-1.3 2.2-1.4-.5a7.8 7.8 0 0 1-1.5.9l-.2 1.5h-2.6l-.3-1.5a7.8 7.8 0 0 1-1.5-.9l-1.4.5-1.3-2.2 1.1-.9a7.4 7.4 0 0 1 0-1.8l-1.1-.9 1.3-2.2 1.4.5a7.8 7.8 0 0 1 1.5-.9l.3-1.5h2.6l.2 1.5a7.8 7.8 0 0 1 1.5.9l1.4-.5 1.3 2.2-1.1.9a7.4 7.4 0 0 1-.1 1.7Z" transform="translate(-1 -1)" />
      <circle cx="12" cy="12" r="8.5" />
    </svg>
  );
}

function Modal({ title, onClose, children, className = '' }) {
  useEffect(() => {
    function onKeyDown(event) {
      if (event.key === 'Escape') onClose();
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  return (
    <div className="modal-backdrop" onMouseDown={(event) => {
      if (event.target === event.currentTarget) onClose();
    }}>
      <section className={`modal-card ${className}`} role="dialog" aria-modal="true" aria-label={title}>
        <div className="modal-heading">
          <h2>{title}</h2>
          <button className="icon-button close-button" type="button" onClick={onClose} aria-label="Close">
            <span aria-hidden="true">×</span>
          </button>
        </div>
        {children}
      </section>
    </div>
  );
}

function ActivityManager({ activities, onChange, onClose }) {
  const [newName, setNewName] = useState('');
  const [editingIndex, setEditingIndex] = useState(-1);
  const [editingName, setEditingName] = useState('');
  const [error, setError] = useState('');

  function validateName(value, index = -1) {
    const name = value.trim();
    if (!name) return 'Enter an activity name.';
    if (name.length > MAX_ACTIVITY_LENGTH) {
      return `Keep names to ${MAX_ACTIVITY_LENGTH} characters or fewer.`;
    }
    if (activities.some((activity, activityIndex) =>
      activityIndex !== index && activity.toLocaleLowerCase() === name.toLocaleLowerCase())) {
      return 'That activity is already on your wheel.';
    }
    return '';
  }

  function addActivity(event) {
    event.preventDefault();
    const name = newName.trim();
    const validationError = validateName(name);
    if (validationError) {
      setError(validationError);
      return;
    }
    onChange([...activities, name]);
    setNewName('');
    setError('');
  }

  function saveEdit(index) {
    const name = editingName.trim();
    const validationError = validateName(name, index);
    if (validationError) {
      setError(validationError);
      return;
    }
    const updated = [...activities];
    updated[index] = name;
    onChange(updated);
    setEditingIndex(-1);
    setError('');
  }

  function deleteActivity(index) {
    if (activities.length === 1) {
      setError('Keep at least one activity on the wheel.');
      return;
    }
    onChange(activities.filter((_, activityIndex) => activityIndex !== index));
    setError('');
  }

  function restoreDefaults() {
    if (window.confirm('Restore the original 13 activities? Your current list will be replaced.')) {
      onChange([...DEFAULT_ACTIVITIES]);
      setEditingIndex(-1);
      setError('');
    }
  }

  return (
    <Modal title="Your activities" onClose={onClose} className="activity-modal">
      <form className="add-activity-form" onSubmit={addActivity}>
        <label className="sr-only" htmlFor="new-activity">New activity</label>
        <input
          id="new-activity"
          value={newName}
          maxLength={MAX_ACTIVITY_LENGTH}
          onChange={(event) => { setNewName(event.target.value); setError(''); }}
          placeholder="Add something fun…"
          autoComplete="off"
        />
        <button className="add-button" type="submit" aria-label="Add activity">Add</button>
      </form>

      <p className="activity-count">{activities.length} {activities.length === 1 ? 'activity' : 'activities'} on your wheel</p>
      <ul className="activity-list">
        {activities.map((activity, index) => (
          <li className="activity-row" key={`${index}-${activity}`}>
            {editingIndex === index ? (
              <form className="edit-activity-form" onSubmit={(event) => { event.preventDefault(); saveEdit(index); }}>
                <input
                  aria-label={`Rename ${activity}`}
                  value={editingName}
                  maxLength={MAX_ACTIVITY_LENGTH}
                  onChange={(event) => { setEditingName(event.target.value); setError(''); }}
                  autoFocus
                />
                <button className="small-action save-action" type="submit">Save</button>
                <button className="small-action" type="button" onClick={() => setEditingIndex(-1)}>Cancel</button>
              </form>
            ) : (
              <>
                <span className="activity-name">{activity}</span>
                <div className="row-actions">
                  <button
                    className="small-action"
                    type="button"
                    onClick={() => { setEditingIndex(index); setEditingName(activity); setError(''); }}
                    aria-label={`Rename ${activity}`}
                  >Edit</button>
                  <button
                    className="small-action delete-action"
                    type="button"
                    onClick={() => deleteActivity(index)}
                    aria-label={`Delete ${activity}`}
                    disabled={activities.length === 1}
                  >Delete</button>
                </div>
              </>
            )}
          </li>
        ))}
      </ul>
      {error && <p className="form-error" role="alert">{error}</p>}
      <button className="restore-button" type="button" onClick={restoreDefaults}>Restore default activities</button>
    </Modal>
  );
}

export default function App() {
  const [activities, setActivities] = useState(loadActivities);
  const [rotation, setRotation] = useState(0);
  const [spinning, setSpinning] = useState(false);
  const [shuffling, setShuffling] = useState(false);
  const [winner, setWinner] = useState('');
  const [showSettings, setShowSettings] = useState(false);
  const [storageError, setStorageError] = useState('');
  const animationRef = useRef(0);
  const spinningRef = useRef(false);
  const shuffleTimeoutRef = useRef(0);
  const sound = useSound();

  useEffect(() => {
    try {
      saveActivities(activities);
      setStorageError('');
    } catch (error) {
      console.error('Unable to save activities to local storage.', error);
      setStorageError('Your changes could not be saved on this device.');
    }
  }, [activities]);

  useEffect(() => () => {
    cancelAnimationFrame(animationRef.current);
    window.clearTimeout(shuffleTimeoutRef.current);
    sound.stopSpin();
  }, [sound.stopSpin]);

  function spinWheel() {
    if (spinningRef.current || shuffling) return;
    spinningRef.current = true;
    setSpinning(true);
    setWinner('');
    sound.startSpin();

    const selectedIndex = randomInteger(activities.length);
    const startRotation = rotation;
    const targetRotation = getRandomSpinTarget(startRotation, selectedIndex, activities.length);
    const startTime = performance.now();
    const slice = (Math.PI * 2) / activities.length;
    let lastBoundary = Math.floor(startRotation / slice);

    function animate(now) {
      const progress = Math.min(1, (now - startTime) / SPIN_DURATION);
      const eased = 1 - (1 - progress) ** 4;
      const currentRotation = startRotation + (targetRotation - startRotation) * eased;
      const boundary = Math.floor(currentRotation / slice);
      for (let crossing = lastBoundary; crossing < boundary; crossing += 1) sound.tick();
      lastBoundary = boundary;
      setRotation(currentRotation);

      if (progress < 1) {
        animationRef.current = requestAnimationFrame(animate);
        return;
      }

      setRotation(targetRotation);
      const actualWinnerIndex = getIndexAtPointer(targetRotation, activities.length);
      setWinner(activities[actualWinnerIndex]);
      spinningRef.current = false;
      setSpinning(false);
      sound.stopSpin();
      sound.win();
    }

    animationRef.current = requestAnimationFrame(animate);
  }

  function shuffleWheel() {
    if (spinningRef.current || shuffling) return;
    setWinner('');
    setActivities((current) => fisherYatesShuffle(current));
    setShuffling(true);
    shuffleTimeoutRef.current = window.setTimeout(() => setShuffling(false), 520);
  }

  const busy = spinning || shuffling;

  return (
    <main className="app-shell">
      <header className="top-bar">
        <a className="brand" href="/" aria-label="FreeSpin home">
          <span className="brand-mark" aria-hidden="true">✦</span>
          <span>Free<span>Spin</span></span>
        </a>
        <div className="header-actions">
          <button
            className={`icon-button sound-toggle${sound.enabled ? '' : ' is-muted'}`}
            type="button"
            onClick={() => sound.setEnabled((enabled) => !enabled)}
            aria-label={sound.enabled ? 'Mute sounds' : 'Turn sounds on'}
            aria-pressed={sound.enabled}
          >
            <SoundIcon enabled={sound.enabled} />
          </button>
          <button
            className="icon-button"
            type="button"
            onClick={() => setShowSettings(true)}
            disabled={busy}
            aria-label="Settings and activities"
          >
            <SettingsIcon />
          </button>
        </div>
      </header>

      <section className="wheel-screen" aria-label="Activity picker">
        <div className="intro">
          <p className="eyebrow">A little free time?</p>
          <h1>Let the wheel decide<span>.</span></h1>
          <p className="subheading">One spin. One fun idea.</p>
        </div>

        <div className={`wheel-frame${shuffling ? ' is-shuffling' : ''}`}>
          <div className="wheel-glow" aria-hidden="true" />
          <CanvasWheel activities={activities} rotation={rotation} spinning={spinning} />
        </div>

        <div className="wheel-controls">
          <button className="spin-button" type="button" onClick={spinWheel} disabled={busy}>
            <span className="spin-sparkle" aria-hidden="true">✦</span>
            {spinning ? 'SPINNING…' : winner ? 'SPIN AGAIN' : 'SPIN'}
          </button>
          <button className="shuffle-button" type="button" onClick={shuffleWheel} disabled={busy}>
            <span aria-hidden="true">⤨</span> SHUFFLE
          </button>
        </div>
        <p className="wheel-hint" aria-live="polite">
          {shuffling ? 'Mixing things up…' : `${activities.length} possibilities. What will it be?`}
        </p>
      </section>

      {winner && (
        <div className="result-backdrop">
          <section className="result-card" role="dialog" aria-modal="true" aria-label="Your activity">
            <span className="result-orbit orbit-one" aria-hidden="true">✦</span>
            <span className="result-orbit orbit-two" aria-hidden="true">✧</span>
            <p className="eyebrow">Your next little adventure</p>
            <h2>{winner}</h2>
            <p className="result-message">Sounds like a lovely way to spend your time.</p>
            <button className="spin-button result-spin" type="button" onClick={spinWheel}>SPIN AGAIN</button>
            <button className="text-button" type="button" onClick={() => setWinner('')}>BACK TO WHEEL</button>
          </section>
        </div>
      )}

      {showSettings === true && (
        <Modal title="Settings" onClose={() => setShowSettings(false)} className="settings-modal">
          <button
            className="setting-sound-row"
            type="button"
            onClick={() => sound.setEnabled((enabled) => !enabled)}
            aria-pressed={sound.enabled}
          >
            <span className="setting-sound-label"><SoundIcon enabled={sound.enabled} />Sound effects</span>
            <span className={`toggle-switch${sound.enabled ? ' active' : ''}`} aria-hidden="true"><span /></span>
          </button>
          <label className={`volume-setting${sound.enabled ? '' : ' disabled'}`} htmlFor="volume">
            <span>Volume</span>
            <span className="volume-value">{Math.round(sound.volume * 100)}%</span>
            <input
              id="volume"
              type="range"
              min="0"
              max="1"
              step="0.01"
              value={sound.volume}
              onChange={(event) => sound.setVolume(Number(event.target.value))}
              disabled={!sound.enabled}
            />
          </label>
          <button className="manage-activities-button" type="button" onClick={() => setShowSettings('activities')}>
            <span><strong>Manage activities</strong><small>Add, rename or remove wheel entries</small></span>
            <span aria-hidden="true">›</span>
          </button>
        </Modal>
      )}

      {showSettings === 'activities' && (
        <ActivityManager
          activities={activities}
          onChange={setActivities}
          onClose={() => setShowSettings(false)}
        />
      )}
      {storageError && <p className="storage-warning" role="alert">{storageError}</p>}
    </main>
  );
}
