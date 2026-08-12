// Oyun değişkenleri
let targetNumber;
let attempts;
let maxAttempts;
let maxRange;
let isGameOver;
let currentDifficulty = 'easy';

// Ses Bağlamı (Web Audio API)
const AudioContext = window.AudioContext || window.webkitAudioContext;
let audioCtx;

function initAudio() {
    if (!audioCtx) {
        audioCtx = new AudioContext();
    }
    if (audioCtx.state === 'suspended') {
        audioCtx.resume();
    }
}

function playSound(type) {
    initAudio();
    const oscillator = audioCtx.createOscillator();
    const gainNode = audioCtx.createGain();
    
    oscillator.connect(gainNode);
    gainNode.connect(audioCtx.destination);
    
    if (type === 'success') {
        // Başarı Sesi
        oscillator.type = 'sine';
        oscillator.frequency.setValueAtTime(440, audioCtx.currentTime); // A4
        oscillator.frequency.exponentialRampToValueAtTime(880, audioCtx.currentTime + 0.1); // A5
        gainNode.gain.setValueAtTime(0.1, audioCtx.currentTime);
        gainNode.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 0.5);
        oscillator.start();
        oscillator.stop(audioCtx.currentTime + 0.5);
    } else if (type === 'error') {
        // Hata Sesi
        oscillator.type = 'sawtooth';
        oscillator.frequency.setValueAtTime(150, audioCtx.currentTime);
        oscillator.frequency.exponentialRampToValueAtTime(100, audioCtx.currentTime + 0.2);
        gainNode.gain.setValueAtTime(0.1, audioCtx.currentTime);
        gainNode.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 0.2);
        oscillator.start();
        oscillator.stop(audioCtx.currentTime + 0.2);
    } else if (type === 'gameover') {
        // Kaybetme Sesi
        oscillator.type = 'triangle';
        oscillator.frequency.setValueAtTime(200, audioCtx.currentTime);
        oscillator.frequency.exponentialRampToValueAtTime(50, audioCtx.currentTime + 0.5);
        gainNode.gain.setValueAtTime(0.2, audioCtx.currentTime);
        gainNode.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 0.5);
        oscillator.start();
        oscillator.stop(audioCtx.currentTime + 0.5);
    }
}

// DOM Elementleri
const difficultyMenu = document.getElementById('difficultyMenu');
const gameScreen = document.getElementById('gameScreen');
const gameSubtitle = document.getElementById('gameSubtitle');
const diffBtns = document.querySelectorAll('.diff-btn');

const guessInput = document.getElementById('guessInput');
const guessBtn = document.getElementById('guessBtn');
const feedbackDiv = document.getElementById('feedback');
const attemptCountSpan = document.getElementById('attemptCount');
const livesCountSpan = document.getElementById('livesCount');
const restartBtn = document.getElementById('restartBtn');
const changeDiffBtn = document.getElementById('changeDiffBtn');
const highScoreText = document.getElementById('highScoreText');
const container = document.querySelector('.container');

// Zorluk Seçimi
diffBtns.forEach(btn => {
    btn.addEventListener('click', (e) => {
        initAudio(); // Kullanıcı ilk tıkladığında sesi başlat (Tarayıcı politikası)
        currentDifficulty = e.target.dataset.level;
        startGame(currentDifficulty);
    });
});

function startGame(difficulty) {
    if (difficulty === 'easy') {
        maxRange = 50;
        maxAttempts = 10;
        gameSubtitle.textContent = "Kolay: 1 ile 50 arası (10 Hak)";
    } else if (difficulty === 'medium') {
        maxRange = 100;
        maxAttempts = 7;
        gameSubtitle.textContent = "Orta: 1 ile 100 arası (7 Hak)";
    } else if (difficulty === 'hard') {
        maxRange = 200;
        maxAttempts = 5;
        gameSubtitle.textContent = "Zor: 1 ile 200 arası (5 Hak)";
    }
    
    // Ekran geçişi
    difficultyMenu.classList.add('hidden');
    gameScreen.classList.remove('hidden');
    
    // Input placeholder güncelle
    guessInput.max = maxRange;
    guessInput.placeholder = `Tahmininiz (1-${maxRange})...`;
    
    loadHighScore();
    initGame();
}

function initGame() {
    targetNumber = Math.floor(Math.random() * maxRange) + 1;
    attempts = 0;
    isGameOver = false;

    guessInput.value = '';
    guessInput.disabled = false;
    guessInput.focus();
    
    guessBtn.disabled = false;
    
    attemptCountSpan.textContent = attempts;
    updateLives();
    
    feedbackDiv.className = 'feedback hidden';
    feedbackDiv.textContent = '';
    
    restartBtn.classList.add('hidden');
    changeDiffBtn.classList.add('hidden');
}

function updateLives() {
    const livesLeft = maxAttempts - attempts;
    livesCountSpan.textContent = livesLeft;
    if(livesLeft <= 2) {
        livesCountSpan.style.color = '#ef4444'; // Kırmızıya dön
    } else {
        livesCountSpan.style.color = '#fca5a5';
    }
}

function loadHighScore() {
    const hs = localStorage.getItem(`highScore_${currentDifficulty}`);
    if (hs) {
        highScoreText.textContent = `${hs} deneme`;
    } else {
        highScoreText.textContent = "-";
    }
}

function saveHighScore() {
    const hs = localStorage.getItem(`highScore_${currentDifficulty}`);
    if (!hs || attempts < parseInt(hs)) {
        localStorage.setItem(`highScore_${currentDifficulty}`, attempts);
        highScoreText.textContent = `${attempts} deneme (YENİ!)`;
    }
}

function checkGuess() {
    if (isGameOver) return;

    const userGuess = parseInt(guessInput.value);

    if (isNaN(userGuess) || userGuess < 1 || userGuess > maxRange) {
        showFeedback(`Lütfen 1 ile ${maxRange} arasında geçerli bir sayı girin.`, 'lower');
        triggerShake();
        return;
    }

    attempts++;
    attemptCountSpan.textContent = attempts;
    updateLives();

    feedbackDiv.className = 'feedback';
    void feedbackDiv.offsetWidth;

    if (userGuess === targetNumber) {
        playSound('success');
        showFeedback(`Tebrikler! ${attempts}. denemede bildiniz! 🎉`, 'success');
        saveHighScore();
        endGame(true);
    } else {
        // Hatalı tahmin
        if (attempts >= maxAttempts) {
            playSound('gameover');
            showFeedback(`Oyun Bitti! Doğru sayı: ${targetNumber} 😔`, 'lower');
            endGame(false);
        } else {
            playSound('error');
            triggerShake();
            if (userGuess < targetNumber) {
                showFeedback('Daha BÜYÜK bir sayı girin. ⬆️', 'higher');
            } else {
                showFeedback('Daha KÜÇÜK bir sayı girin. ⬇️', 'lower');
            }
        }
    }

    if (!isGameOver) {
        guessInput.value = '';
        guessInput.focus();
    }
}

function showFeedback(message, type) {
    feedbackDiv.textContent = message;
    feedbackDiv.className = `feedback show ${type}`;
}

function triggerShake() {
    container.classList.remove('shake');
    void container.offsetWidth; // Reflow
    container.classList.add('shake');
}

function endGame(won) {
    isGameOver = true;
    
    guessInput.disabled = true;
    guessBtn.disabled = true;
    
    restartBtn.classList.remove('hidden');
    changeDiffBtn.classList.remove('hidden');
    
    setTimeout(() => restartBtn.focus(), 100);
}

// Ana Menüye Dön
changeDiffBtn.addEventListener('click', () => {
    gameScreen.classList.add('hidden');
    difficultyMenu.classList.remove('hidden');
    gameSubtitle.textContent = "Zorluk seviyesini seçerek oyuna başla!";
});

// Event Listeners
guessBtn.addEventListener('click', checkGuess);

guessInput.addEventListener('keypress', function(e) {
    if (e.key === 'Enter') {
        checkGuess();
    }
});

restartBtn.addEventListener('click', initGame);
