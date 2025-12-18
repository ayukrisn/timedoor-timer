/* ============================================
   TIMEDOOR COMPETITION TIMER - JAVASCRIPT
   ============================================
   Handles timer logic, controls, and audio
   ============================================ */

// ----------------------------------------
// DOM ELEMENTS
// ----------------------------------------

// Timer display elements
const hoursDisplay = document.getElementById('hours');
const minutesDisplay = document.getElementById('minutes');
const secondsDisplay = document.getElementById('seconds');
const timerDisplay = document.querySelector('.timer-display');

// Input elements
const inputHours = document.getElementById('input-hours');
const inputMinutes = document.getElementById('input-minutes');
const inputSeconds = document.getElementById('input-seconds');

// Control buttons
const setTimeBtn = document.getElementById('set-time-btn');
const startBtn = document.getElementById('start-btn');
const pauseBtn = document.getElementById('pause-btn');
const resetBtn = document.getElementById('reset-btn');
const fullscreenBtn = document.getElementById('fullscreen-btn');

// Adjustment buttons
const adjustmentBtns = document.querySelectorAll('.btn-adjust');

// Status message
const statusMessage = document.getElementById('status-message');

// Audio element
const alarmSound = document.getElementById('alarm-sound');

// ----------------------------------------
// TIMER STATE
// ----------------------------------------

let timerState = {
    totalSeconds: 0,      // Current remaining seconds
    initialSeconds: 0,    // Original set time (for reset)
    isRunning: false,     // Is timer currently counting down
    intervalId: null,     // Reference to setInterval
    hasFinished: false    // Has timer reached zero
};

// ----------------------------------------
// AUDIO FUNCTIONS
// ----------------------------------------

/**
 * Creates and plays an alarm sound using Web Audio API
 * This avoids the need for external audio files
 */
function playAlarmSound() {
    try {
        // Create audio context
        const audioContext = new (window.AudioContext || window.webkitAudioContext)();

        // Play a series of beeps
        const playBeep = (startTime, frequency, duration) => {
            const oscillator = audioContext.createOscillator();
            const gainNode = audioContext.createGain();

            oscillator.connect(gainNode);
            gainNode.connect(audioContext.destination);

            oscillator.frequency.value = frequency;
            oscillator.type = 'sine';

            // Fade in and out for smoother sound
            gainNode.gain.setValueAtTime(0, startTime);
            gainNode.gain.linearRampToValueAtTime(0.5, startTime + 0.05);
            gainNode.gain.linearRampToValueAtTime(0, startTime + duration);

            oscillator.start(startTime);
            oscillator.stop(startTime + duration);
        };

        // Play 5 beeps with alternating frequencies for a fun alarm
        const now = audioContext.currentTime;
        const beepDuration = 0.2;
        const frequencies = [880, 660, 880, 660, 880]; // A5, E5, A5, E5, A5

        frequencies.forEach((freq, index) => {
            playBeep(now + (index * 0.3), freq, beepDuration);
        });

    } catch (error) {
        console.warn('Could not play alarm sound:', error);
    }
}

/**
 * Stops any ongoing alarm (for future expansion)
 */
function stopAlarmSound() {
    // Currently not needed as we use one-shot beeps
    // But useful for future expansion with looping alarm
}

// ----------------------------------------
// UTILITY FUNCTIONS
// ----------------------------------------

/**
 * Converts hours, minutes, seconds to total seconds
 * @param {number} hours 
 * @param {number} minutes 
 * @param {number} seconds 
 * @returns {number} Total seconds
 */
function toTotalSeconds(hours, minutes, seconds) {
    return (hours * 3600) + (minutes * 60) + seconds;
}

/**
 * Converts total seconds to hours, minutes, seconds object
 * @param {number} totalSeconds 
 * @returns {Object} {hours, minutes, seconds}
 */
function fromTotalSeconds(totalSeconds) {
    const hours = Math.floor(totalSeconds / 3600);
    const minutes = Math.floor((totalSeconds % 3600) / 60);
    const seconds = totalSeconds % 60;
    return { hours, minutes, seconds };
}

/**
 * Pads a number with leading zero if needed
 * @param {number} num 
 * @returns {string} Zero-padded string
 */
function padZero(num) {
    return num.toString().padStart(2, '0');
}

/**
 * Updates the timer display with current time
 */
function updateDisplay() {
    const { hours, minutes, seconds } = fromTotalSeconds(timerState.totalSeconds);
    hoursDisplay.textContent = padZero(hours);
    minutesDisplay.textContent = padZero(minutes);
    secondsDisplay.textContent = padZero(seconds);
}

/**
 * Shows a status message with specified type
 * @param {string} message 
 * @param {string} type - 'success', 'warning', 'error', 'info'
 */
function showStatus(message, type = 'info') {
    statusMessage.textContent = message;
    statusMessage.className = 'status-message ' + type;

    // Auto-clear after 3 seconds
    setTimeout(() => {
        if (statusMessage.textContent === message) {
            statusMessage.textContent = '';
            statusMessage.className = 'status-message';
        }
    }, 3000);
}

/**
 * Updates the visual state of the timer display
 */
function updateTimerVisualState() {
    timerDisplay.classList.remove('running', 'paused', 'finished');

    if (timerState.hasFinished) {
        timerDisplay.classList.add('finished');
    } else if (timerState.isRunning) {
        timerDisplay.classList.add('running');
    } else if (timerState.totalSeconds > 0) {
        timerDisplay.classList.add('paused');
    }
}

/**
 * Updates button states based on timer state
 */
function updateButtonStates() {
    // Start button
    startBtn.disabled = timerState.isRunning || timerState.totalSeconds === 0;

    // Pause button
    pauseBtn.disabled = !timerState.isRunning;

    // Update start button text
    if (timerState.hasFinished) {
        startBtn.innerHTML = '<span class="btn-icon">▶</span> Start';
    } else if (timerState.totalSeconds > 0 && !timerState.isRunning) {
        startBtn.innerHTML = '<span class="btn-icon">▶</span> Resume';
    } else {
        startBtn.innerHTML = '<span class="btn-icon">▶</span> Start';
    }
}

// ----------------------------------------
// TIMER CONTROL FUNCTIONS
// ----------------------------------------

/**
 * Sets the timer to the specified time from inputs
 */
function setTime() {
    // Get values from inputs (with validation)
    let hours = parseInt(inputHours.value) || 0;
    let minutes = parseInt(inputMinutes.value) || 0;
    let seconds = parseInt(inputSeconds.value) || 0;

    // Validate ranges
    hours = Math.max(0, Math.min(99, hours));
    minutes = Math.max(0, Math.min(59, minutes));
    seconds = Math.max(0, Math.min(59, seconds));

    // Update inputs with validated values
    inputHours.value = hours;
    inputMinutes.value = minutes;
    inputSeconds.value = seconds;

    // Calculate total seconds
    const totalSeconds = toTotalSeconds(hours, minutes, seconds);

    if (totalSeconds === 0) {
        showStatus('⚠️ Please enter a time greater than zero', 'warning');
        return;
    }

    // Stop any running timer
    if (timerState.isRunning) {
        stopTimer();
    }

    // Update state
    timerState.totalSeconds = totalSeconds;
    timerState.initialSeconds = totalSeconds;
    timerState.hasFinished = false;

    // Update UI
    updateDisplay();
    updateTimerVisualState();
    updateButtonStates();
    showStatus('✓ Time set! Press Start to begin', 'success');
}

/**
 * Starts or resumes the timer countdown
 */
function startTimer() {
    if (timerState.isRunning || timerState.totalSeconds === 0) {
        return;
    }

    timerState.isRunning = true;
    timerState.hasFinished = false;

    // Start countdown interval (every second)
    timerState.intervalId = setInterval(() => {
        timerState.totalSeconds--;

        updateDisplay();

        // Check if timer has finished
        if (timerState.totalSeconds <= 0) {
            finishTimer();
        }
    }, 1000);

    updateTimerVisualState();
    updateButtonStates();
    showStatus('⏱️ Timer running...', 'info');
}

/**
 * Pauses the timer
 */
function pauseTimer() {
    if (!timerState.isRunning) {
        return;
    }

    stopTimer();
    showStatus('⏸️ Timer paused', 'warning');
}

/**
 * Stops the timer interval (internal use)
 */
function stopTimer() {
    if (timerState.intervalId) {
        clearInterval(timerState.intervalId);
        timerState.intervalId = null;
    }
    timerState.isRunning = false;
    updateTimerVisualState();
    updateButtonStates();
}

/**
 * Handles timer reaching zero
 */
function finishTimer() {
    stopTimer();
    timerState.totalSeconds = 0;
    timerState.hasFinished = true;

    updateDisplay();
    updateTimerVisualState();
    updateButtonStates();

    // Play alarm sound
    playAlarmSound();

    showStatus('🎉 Time\'s up!', 'error');

    // Flash the document title
    let titleFlash = true;
    const originalTitle = document.title;
    const flashInterval = setInterval(() => {
        document.title = titleFlash ? '⏰ TIME\'S UP!' : originalTitle;
        titleFlash = !titleFlash;
    }, 500);

    // Stop flashing after 5 seconds
    setTimeout(() => {
        clearInterval(flashInterval);
        document.title = originalTitle;
    }, 5000);
}

/**
 * Resets the timer to initial set time
 */
function resetTimer() {
    stopTimer();

    // Reset to initial time if set, otherwise to zero
    if (timerState.initialSeconds > 0) {
        timerState.totalSeconds = timerState.initialSeconds;
        showStatus('↺ Timer reset to initial time', 'info');
    } else {
        timerState.totalSeconds = 0;
        showStatus('↺ Timer cleared', 'info');
    }

    timerState.hasFinished = false;

    updateDisplay();
    updateTimerVisualState();
    updateButtonStates();
}

/**
 * Toggles fullscreen mode
 */
function toggleFullscreen() {
    const body = document.body;
    const isFullscreen = body.classList.contains('fullscreen-mode');

    if (!isFullscreen) {
        // Enter fullscreen
        body.classList.add('fullscreen-mode');
        fullscreenBtn.innerHTML = '<span class="btn-icon">⛶</span> Exit';

        // Try to use native fullscreen API
        if (document.documentElement.requestFullscreen) {
            document.documentElement.requestFullscreen().catch(err => {
                console.log('Fullscreen not available:', err);
            });
        }
        showStatus('🖥️ Fullscreen mode - Press F or ESC to exit', 'info');
    } else {
        // Exit fullscreen
        body.classList.remove('fullscreen-mode');
        fullscreenBtn.innerHTML = '<span class="btn-icon">⛶</span> Fullscreen';

        // Exit native fullscreen if active
        if (document.exitFullscreen && document.fullscreenElement) {
            document.exitFullscreen().catch(err => {
                console.log('Exit fullscreen error:', err);
            });
        }
        showStatus('↩️ Exited fullscreen mode', 'info');
    }
}

/**
 * Adjusts the timer by adding or subtracting seconds
 * @param {number} secondsToAdd - Positive or negative number of seconds
 */
function adjustTime(secondsToAdd) {
    const newTotal = timerState.totalSeconds + secondsToAdd;

    // Don't allow negative time
    if (newTotal < 0) {
        timerState.totalSeconds = 0;
        showStatus('⚠️ Cannot go below zero', 'warning');
    } else if (newTotal > 359999) {
        // Max 99:59:59
        timerState.totalSeconds = 359999;
        showStatus('⚠️ Maximum time reached', 'warning');
    } else {
        timerState.totalSeconds = newTotal;
        const action = secondsToAdd > 0 ? 'added' : 'removed';
        const amount = Math.abs(secondsToAdd);
        showStatus(`${secondsToAdd > 0 ? '+' : '−'}${amount}s ${action}`, 'success');
    }

    // Clear finished state if time was added
    if (timerState.totalSeconds > 0) {
        timerState.hasFinished = false;
    }

    updateDisplay();
    updateTimerVisualState();
    updateButtonStates();
}

// ----------------------------------------
// EVENT LISTENERS
// ----------------------------------------

// Set time button
setTimeBtn.addEventListener('click', setTime);

// Main control buttons
startBtn.addEventListener('click', startTimer);
pauseBtn.addEventListener('click', pauseTimer);
resetBtn.addEventListener('click', resetTimer);
fullscreenBtn.addEventListener('click', toggleFullscreen);

// Time adjustment buttons
adjustmentBtns.forEach(btn => {
    btn.addEventListener('click', () => {
        const seconds = parseInt(btn.dataset.seconds);
        adjustTime(seconds);
    });
});

// Input field enter key handling
[inputHours, inputMinutes, inputSeconds].forEach(input => {
    input.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') {
            setTime();
        }
    });
});

// Input validation (prevent negative and enforce max)
inputHours.addEventListener('input', () => {
    let value = parseInt(inputHours.value) || 0;
    inputHours.value = Math.max(0, Math.min(99, value));
});

inputMinutes.addEventListener('input', () => {
    let value = parseInt(inputMinutes.value) || 0;
    inputMinutes.value = Math.max(0, Math.min(59, value));
});

inputSeconds.addEventListener('input', () => {
    let value = parseInt(inputSeconds.value) || 0;
    inputSeconds.value = Math.max(0, Math.min(59, value));
});

// Keyboard shortcuts
document.addEventListener('keydown', (e) => {
    // Space bar to start/pause
    if (e.code === 'Space' && e.target.tagName !== 'INPUT') {
        e.preventDefault();
        if (timerState.isRunning) {
            pauseTimer();
        } else if (timerState.totalSeconds > 0) {
            startTimer();
        }
    }

    // R key to reset
    if (e.code === 'KeyR' && e.target.tagName !== 'INPUT') {
        e.preventDefault();
        resetTimer();
    }

    // F key for fullscreen
    if (e.code === 'KeyF' && e.target.tagName !== 'INPUT') {
        e.preventDefault();
        toggleFullscreen();
    }

    // Escape to exit fullscreen or stop alarm visual effects
    if (e.code === 'Escape') {
        if (document.body.classList.contains('fullscreen-mode')) {
            toggleFullscreen();
        } else if (timerState.hasFinished) {
            timerState.hasFinished = false;
            updateTimerVisualState();
        }
    }
});

// ----------------------------------------
// INITIALIZATION
// ----------------------------------------

/**
 * Initialize the timer on page load
 */
function init() {
    // Set default time to 5 minutes
    inputHours.value = 0;
    inputMinutes.value = 5;
    inputSeconds.value = 0;

    // Reset display
    updateDisplay();
    updateButtonStates();

    // Show welcome message
    showStatus('👋 Set your time and press Start!', 'info');

    console.log('🎮 Timedoor Competition Timer initialized!');
    console.log('Keyboard shortcuts: Space = Start/Pause, R = Reset, Escape = Stop alarm');
}

// Run initialization when DOM is ready
document.addEventListener('DOMContentLoaded', init);

// Also run immediately in case DOM is already loaded
if (document.readyState !== 'loading') {
    init();
}
