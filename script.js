/* ==========================================================================
   Surprise Birthday Website Interactive Controller (script.js)
   ========================================================================== */

document.addEventListener('DOMContentLoaded', () => {
  
  // --- UI Elements ---
  const screens = document.querySelectorAll('.screen');
  const btnToCountdown = document.getElementById('btn-to-countdown');
  const btnToGallery = document.getElementById('btn-to-gallery');
  const btnToMessage = document.getElementById('btn-to-message');
  const btnToFinal = document.getElementById('btn-to-final');
  const btnReplay = document.getElementById('btn-replay');
  const btnMusicToggle = document.getElementById('btn-music-toggle');
  const iconMuted = document.querySelector('.icon-muted');
  const iconPlaying = document.querySelector('.icon-playing');
  const typewriterText = document.getElementById('typewriter-text');
  const quotesContainer = document.getElementById('quotes-container');

  // --- Canvas Settings ---
  const bgCanvas = document.getElementById('bg-canvas');
  const cursorCanvas = document.getElementById('cursor-canvas');
  const fireworksCanvas = document.getElementById('fireworks-canvas');
  
  const bgCtx = bgCanvas.getContext('2d');
  const cursorCtx = cursorCanvas.getContext('2d');
  const fwCtx = fireworksCanvas.getContext('2d');

  let width = window.innerWidth;
  let height = window.innerHeight;

  // Resize canvas handler
  function resizeCanvases() {
    width = window.innerWidth;
    height = window.innerHeight;
    
    bgCanvas.width = width;
    bgCanvas.height = height;
    cursorCanvas.width = width;
    cursorCanvas.height = height;
    fireworksCanvas.width = width;
    fireworksCanvas.height = height;
  }
  
  window.addEventListener('resize', resizeCanvases);
  resizeCanvases();

  // --- 1. Audio System (Web Audio Synth & MP3 Fallback) ---
  let audioCtx = null;
  let masterGain = null;
  let isMuted = true;
  let currentTempoBpm = 95;
  let musicSequencerId = null;
  let melodyIndex = 0;
  let mp3Audio = null;
  let isUsingMp3 = false;
  let musicStarted = false;

  // Romantic Happy Birthday melody arrangement (high octave music box style)
  const FREQS = {
    'C4': 261.63, 'D4': 293.66, 'E4': 329.63, 'F4': 349.23, 'G4': 392.00, 'A4': 440.00, 'Bb4': 466.16,
    'C5': 523.25, 'D5': 587.33, 'E5': 659.25, 'F5': 698.46, 'G5': 783.99, 'A5': 880.00, 'Bb5': 932.33, 'C6': 1046.50,
    'D6': 1174.66, 'E6': 1318.51, 'F6': 1396.91
  };

  const melody = [
    // Measure 1
    { pitch: 'C5', beat: 0, duration: 0.5 },
    { pitch: 'C5', beat: 0.5, duration: 0.5 },
    { pitch: 'D5', beat: 1, duration: 1 },
    { pitch: 'C5', beat: 2, duration: 1 },
    // Measure 2
    { pitch: 'F5', beat: 3, duration: 1, chord: ['F4', 'A4'] },
    { pitch: 'E5', beat: 4, duration: 2 },
    // Measure 3
    { pitch: 'C5', beat: 6, duration: 0.5 },
    { pitch: 'C5', beat: 6.5, duration: 0.5 },
    { pitch: 'D5', beat: 7, duration: 1 },
    { pitch: 'C5', beat: 8, duration: 1 },
    // Measure 4
    { pitch: 'G5', beat: 9, duration: 1, chord: ['C4', 'E4', 'G4'] },
    { pitch: 'F5', beat: 10, duration: 2 },
    // Measure 5
    { pitch: 'C5', beat: 12, duration: 0.5 },
    { pitch: 'C5', beat: 12.5, duration: 0.5 },
    { pitch: 'C6', beat: 13, duration: 1, chord: ['F4', 'A4', 'C5'] },
    { pitch: 'A5', beat: 14, duration: 1 },
    // Measure 6
    { pitch: 'F5', beat: 15, duration: 1 },
    { pitch: 'E5', beat: 16, duration: 1, chord: ['C4', 'G4'] },
    { pitch: 'D5', beat: 17, duration: 2 },
    // Measure 7
    { pitch: 'Bb5', beat: 18, duration: 0.5 },
    { pitch: 'Bb5', beat: 18.5, duration: 0.5 },
    { pitch: 'A5', beat: 19, duration: 1, chord: ['F4', 'C5'] },
    { pitch: 'F5', beat: 20, duration: 1 },
    // Measure 8
    { pitch: 'G5', beat: 21, duration: 1, chord: ['C4', 'Bb4'] },
    { pitch: 'F5', beat: 22, duration: 2, chord: ['F3', 'F4', 'A4'] }
  ];

  // Try to preload MP3 to see if it exists
  function checkAndInitMp3() {
    mp3Audio = new Audio();
    mp3Audio.src = 'music/birthday.mp3';
    mp3Audio.loop = true;
    
    // Test if file exists and can load
    mp3Audio.addEventListener('canplaythrough', () => {
      isUsingMp3 = true;
      console.log("Custom MP3 found! Using MP3 player instead of synthesizer.");
    }, { once: true });

    mp3Audio.addEventListener('error', () => {
      isUsingMp3 = false;
      console.log("No custom MP3 found (or browser blocked it). Falling back to Web Audio Synthesizer.");
    }, { once: true });
  }
  
  checkAndInitMp3();

  // Initialize Web Audio API Synth
  function initSynth() {
    if (audioCtx) return;
    
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    audioCtx = new AudioContextClass();
    
    // Create master gain control
    masterGain = audioCtx.createGain();
    masterGain.gain.setValueAtTime(0.12, audioCtx.currentTime); // volume control
    
    // Dreamy Delay (Echo) effect
    const delayNode = audioCtx.createDelay(1.0);
    const feedbackNode = audioCtx.createGain();
    
    delayNode.delayTime.setValueAtTime(0.4, audioCtx.currentTime); // 400ms delay time
    feedbackNode.gain.setValueAtTime(0.35, audioCtx.currentTime);  // feedback amount
    
    // Wire up routing
    delayNode.connect(feedbackNode);
    feedbackNode.connect(delayNode);
    
    masterGain.connect(audioCtx.destination);
    masterGain.connect(delayNode);
    delayNode.connect(audioCtx.destination);
  }

  // Play a single chime note in synthesizer
  function playSynthNote(pitchName, startTime, duration, volume = 0.1) {
    if (!audioCtx) return;
    
    const freq = FREQS[pitchName];
    if (!freq) return;

    // Triangle oscillator for soft bell timbre
    const osc = audioCtx.createOscillator();
    const gainNode = audioCtx.createGain();
    
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, startTime);
    
    // Envelope: Quick attack, soft sustain/decay, long chime ring
    gainNode.gain.setValueAtTime(0, startTime);
    gainNode.gain.linearRampToValueAtTime(volume, startTime + 0.005);
    gainNode.gain.exponentialRampToValueAtTime(volume * 0.4, startTime + 0.15);
    gainNode.gain.exponentialRampToValueAtTime(0.0001, startTime + duration + 1.2);
    
    osc.connect(gainNode);
    gainNode.connect(masterGain);
    
    osc.start(startTime);
    osc.stop(startTime + duration + 1.4);
  }

  // Sequencer loop for playing Happy Birthday notes
  function runSequencer() {
    if (!audioCtx || isMuted || isUsingMp3) return;

    const beatDurationSec = 60 / currentTempoBpm;
    const lookAheadTime = 0.15; // Schedule slightly early to prevent stuttering
    const now = audioCtx.currentTime;

    // Sequence schedule loop
    melody.forEach(note => {
      const noteTime = note.beat * beatDurationSec;
      const loopOffset = Math.floor(melodyIndex / melody.length) * (24 * beatDurationSec);
      const absolutePlayTime = noteTime + loopOffset;

      // Schedule notes that fall within the lookahead window
      if (absolutePlayTime > now - 0.05 && absolutePlayTime < now + lookAheadTime) {
        // Play main melody note
        playSynthNote(note.pitch, absolutePlayTime, note.duration * beatDurationSec, 0.15);
        
        // Play accompaniment chords if present
        if (note.chord) {
          note.chord.forEach(chordPitch => {
            playSynthNote(chordPitch, absolutePlayTime, note.duration * beatDurationSec, 0.04);
          });
        }
      }
    });

    melodyIndex++;
    if (melodyIndex >= melody.length * 100) {
      melodyIndex = 0; // Prevent infinite number growth
    }

    // Schedule next beat check
    const checkIntervalMs = (beatDurationSec / 2) * 1000;
    musicSequencerId = setTimeout(runSequencer, checkIntervalMs);
  }

  // Master music toggle (Play/Pause)
  function toggleMusic() {
    if (!musicStarted) {
      musicStarted = true;
      if (isUsingMp3) {
        mp3Audio.play()
          .then(() => {
            isMuted = false;
            updateMusicUI();
          })
          .catch(err => {
            console.log("Audio playback failed, falling back to synth.", err);
            isUsingMp3 = false;
            initSynth();
            isMuted = false;
            runSequencer();
            updateMusicUI();
          });
        return;
      } else {
        initSynth();
        isMuted = false;
        runSequencer();
        updateMusicUI();
        return;
      }
    }

    // Regular play/pause toggle
    isMuted = !isMuted;
    if (isUsingMp3) {
      if (isMuted) {
        mp3Audio.pause();
      } else {
        mp3Audio.play().catch(e => console.log("Play failed: ", e));
      }
    } else {
      if (isMuted) {
        if (musicSequencerId) clearTimeout(musicSequencerId);
      } else {
        if (audioCtx && audioCtx.state === 'suspended') {
          audioCtx.resume();
        }
        initSynth();
        // Reset melody sequencer timeline
        melodyIndex = 0;
        runSequencer();
      }
    }
    updateMusicUI();
  }

  function updateMusicUI() {
    if (isMuted) {
      iconMuted.classList.remove('hidden');
      iconPlaying.classList.add('hidden');
      btnMusicToggle.classList.remove('playing');
    } else {
      iconMuted.classList.add('hidden');
      iconPlaying.classList.remove('hidden');
      btnMusicToggle.classList.add('playing');
    }
  }

  btnMusicToggle.addEventListener('click', toggleMusic);


  // --- 2. Screen Navigation Controller ---
  let currentScreenIdx = 0;

  function changeScreen(nextIndex) {
    if (nextIndex < 0 || nextIndex >= screens.length) return;
    
    // Setup transition: slide exit current screen
    const currentScreen = screens[currentScreenIdx];
    currentScreen.classList.add('exit-left');
    
    setTimeout(() => {
      currentScreen.classList.remove('active', 'exit-left');
      
      const nextScreen = screens[nextIndex];
      nextScreen.classList.add('active');
      currentScreenIdx = nextIndex;

      // Handle screen-specific initializers
      onScreenActive(nextIndex);
    }, 700);
  }

  function onScreenActive(index) {
    if (index === 1) {
      // 2️⃣ Countdown / Greeting: Trigger typewriter effect
      startTypewriter();
      // Spawn floating balloons
      spawnBalloonsInterval = setInterval(createBalloon, 800);
    } else {
      // Clean up balloon spawner when leaving screen 2
      if (spawnBalloonsInterval) {
        clearInterval(spawnBalloonsInterval);
        spawnBalloonsInterval = null;
      }
    }

    if (index === 2) {
      // 3️⃣ Gallery: Trigger gentle confetti shower on entrance
      createConfettiBlast(20, width / 2, height / 3);
      
      // Staggered reveal: drawings fade into real photos one by one
      const cards = document.querySelectorAll('#screen-gallery .polaroid-card');
      cards.forEach((card, idx) => {
        card.classList.remove('revealed');
        setTimeout(() => {
          card.classList.add('revealed');
        }, 1200 + idx * 800); // 800ms staggered delay
      });
    }

    if (index === 3) {
      // 4️⃣ Quote page: start drifting quotes
      startFloatingQuotes();
    } else {
      stopFloatingQuotes();
    }

    if (index === 4) {
      // 5️⃣ Climax: Enable heavy fireworks & confetti
      startClimaxEffects();
      // If synth is playing, speed up bpm slightly to make the song feel grander!
      currentTempoBpm = 105;
      
      // Reveal final couple photo after fireworks burst
      const finalCard = document.querySelector('#screen-final .final-polaroid');
      if (finalCard) {
        finalCard.classList.remove('revealed');
        setTimeout(() => {
          finalCard.classList.add('revealed');
        }, 1800);
      }
    } else {
      stopClimaxEffects();
      currentTempoBpm = 95;
    }
  }

  // Next Buttons Listeners
  btnToCountdown.addEventListener('click', () => {
    // Starting user interaction triggers audio initialization (browser restriction bypass)
    if (!musicStarted) {
      toggleMusic();
    }
    changeScreen(1);
  });

  btnToGallery.addEventListener('click', () => changeScreen(2));
  btnToMessage.addEventListener('click', () => changeScreen(3));
  btnToFinal.addEventListener('click', () => changeScreen(4));

  btnReplay.addEventListener('click', () => {
    // Reset back to welcome screen
    const activeScreen = screens[currentScreenIdx];
    activeScreen.classList.remove('active');
    
    screens[0].classList.add('active');
    currentScreenIdx = 0;
    
    // Stop fireworks
    stopClimaxEffects();
    
    // Reset typewriter text
    typewriterText.innerHTML = '';

    // Reset sketch animations
    document.querySelectorAll('.polaroid-card').forEach(card => {
      card.classList.remove('revealed');
    });
    const finalCard = document.querySelector('#screen-final .final-polaroid');
    if (finalCard) {
      finalCard.classList.remove('revealed');
    }
  });


  // --- 3. Typing Animation (Screen 2) ---
  const typingParagraphs = [
    "Today is your special day, my love! 🎂",
    "To the most amazing person in the world, the girl who stole my heart... Happy Birthday, Abhi! 💖",
    "Every day with you is a gift, but today is extra special because it's the day you came into this world to spread warmth, laughter, and endless love. I am so incredibly lucky to have you. ✨"
  ];
  let typingTimeoutId = null;

  function startTypewriter() {
    if (typingTimeoutId) clearTimeout(typingTimeoutId);
    typewriterText.innerHTML = '';
    
    let textIdx = 0;
    let charIdx = 0;
    
    function type() {
      if (textIdx < typingParagraphs.length) {
        const currentPara = typingParagraphs[textIdx];
        if (charIdx === 0) {
          const p = document.createElement('p');
          p.style.marginBottom = '15px';
          typewriterText.appendChild(p);
        }
        
        const activeP = typewriterText.lastElementChild;
        activeP.innerHTML = currentPara.slice(0, charIdx + 1) + '<span class="typing-cursor">|</span>';
        
        charIdx++;
        
        if (charIdx < currentPara.length) {
          typingTimeoutId = setTimeout(type, 35);
        } else {
          // Remove cursor from completed paragraph
          activeP.innerHTML = currentPara;
          textIdx++;
          charIdx = 0;
          typingTimeoutId = setTimeout(type, 700);
        }
      }
    }
    type();
  }


  // --- 4. Balloons Generator (Screen 2) ---
  let spawnBalloonsInterval = null;
  const balloonColors = ['#ff2e93', '#ff7ebb', '#ffd700', '#9d4edd', '#ff4d6d', '#ff85a1', '#7209b7'];

  function createBalloon() {
    // Only spawn balloons if screen 2 is active
    if (currentScreenIdx !== 1) return;

    const balloon = document.createElement('div');
    balloon.classList.add('balloon-element');
    
    const randomColor = balloonColors[Math.floor(Math.random() * balloonColors.length)];
    balloon.style.backgroundColor = randomColor;
    balloon.style.color = randomColor; // For the triangle tip border color
    
    const xPos = Math.random() * (width - 80) + 20;
    balloon.style.left = `${xPos}px`;
    
    const scale = Math.random() * 0.4 + 0.8;
    balloon.style.transform = `scale(${scale})`;
    
    // Randomize floating speed
    const duration = Math.random() * 5 + 7; // 7s to 12s
    balloon.style.animationDuration = `${duration}s`;
    
    // Add balloon string
    const string = document.createElement('div');
    string.classList.add('balloon-string');
    balloon.appendChild(string);
    
    screens[1].appendChild(balloon);
    
    // Remove element after animation completes
    setTimeout(() => {
      if (balloon.parentNode) {
        balloon.parentNode.removeChild(balloon);
      }
    }, duration * 1000);
  }


  // --- 5. Floating Love Quotes (Screen 4) ---
  const quotesList = [
    "You are my today & all of my tomorrows ❤️",
    "Your smile is my favorite sight in the world ✨",
    "Loving you is as natural as breathing... 🥰",
    "Together is my favorite place to be 🗺️",
    "You make my heart skip a beat! 💓",
    "I love you to the moon and back 🌙",
    "My favorite notification is your name 📱",
    "You hold my heart in your hands... 🤝",
    "Every love story is beautiful, but ours is my favorite 📖"
  ];
  let quoteSpawnInterval = null;

  function spawnQuote() {
    if (currentScreenIdx !== 3) return;

    const quoteText = quotesList[Math.floor(Math.random() * quotesList.length)];
    const el = document.createElement('div');
    el.classList.add('floating-quote-element');
    el.innerText = quoteText;

    const startX = Math.random() * (width - 250);
    el.style.left = `${startX}px`;
    
    // Random size & speed
    const scale = Math.random() * 0.3 + 0.85;
    el.style.fontSize = `${scale * 1.6}rem`;
    
    const duration = Math.random() * 6 + 14; // 14s to 20s
    el.style.animationDuration = `${duration}s`;
    
    quotesContainer.appendChild(el);

    // Clean up
    setTimeout(() => {
      if (el.parentNode) {
        el.parentNode.removeChild(el);
      }
    }, duration * 1000);
  }

  function startFloatingQuotes() {
    stopFloatingQuotes();
    // Spawn initial quotes
    for (let i = 0; i < 4; i++) {
      setTimeout(spawnQuote, i * 2000);
    }
    quoteSpawnInterval = setInterval(spawnQuote, 4000);
  }

  function stopFloatingQuotes() {
    if (quoteSpawnInterval) {
      clearInterval(quoteSpawnInterval);
      quoteSpawnInterval = null;
    }
    quotesContainer.innerHTML = '';
  }


  // --- 6. Background Particle Engine (Stars & Sparkles) ---
  const bgParticles = [];
  const totalBgParticles = 80;

  class BackgroundParticle {
    constructor() {
      this.reset();
      this.y = Math.random() * height; // start distributed
    }
    
    reset() {
      this.x = Math.random() * width;
      this.y = height + 10;
      this.size = Math.random() * 2 + 1; // 1px to 3px
      this.speed = Math.random() * 0.4 + 0.1;
      this.opacity = Math.random() * 0.6 + 0.2;
      this.twinkleSpeed = Math.random() * 0.02 + 0.005;
      this.isHeart = Math.random() < 0.15; // 15% are floating hearts
      this.color = this.isHeart ? 'rgba(255, 46, 147, 0.4)' : 'rgba(255, 255, 255, 0.5)';
      this.angle = Math.random() * Math.PI * 2;
    }

    update() {
      this.y -= this.speed;
      this.angle += 0.01;
      this.x += Math.sin(this.angle) * 0.15; // slow sway
      
      // Twinkle opacity
      this.opacity += this.twinkleSpeed;
      if (this.opacity > 0.85 || this.opacity < 0.15) {
        this.twinkleSpeed = -this.twinkleSpeed;
      }
      
      // Recycle particle at top
      if (this.y < -10) {
        this.reset();
      }
    }

    draw() {
      bgCtx.save();
      bgCtx.globalAlpha = this.opacity;
      
      if (this.isHeart) {
        drawCanvasHeart(bgCtx, this.x, this.y, this.size * 2, this.color);
      } else {
        bgCtx.fillStyle = this.color;
        // Soft glowing circle for star
        bgCtx.shadowBlur = 8;
        bgCtx.shadowColor = '#ffffff';
        bgCtx.beginPath();
        bgCtx.arc(this.x, this.y, this.size, 0, Math.PI * 2);
        bgCtx.fill();
      }
      bgCtx.restore();
    }
  }

  // Draw heart helper
  function drawCanvasHeart(ctx, x, y, size, color) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(x, y + size / 4);
    ctx.quadraticCurveTo(x, y, x + size / 2, y);
    ctx.quadraticCurveTo(x + size, y, x + size, y + size / 3);
    ctx.quadraticCurveTo(x + size, y + size * 2/3, x, y + size * 1.1);
    ctx.quadraticCurveTo(x - size, y + size * 2/3, x - size, y + size / 3);
    ctx.quadraticCurveTo(x - size, y, x - size / 2, y);
    ctx.quadraticCurveTo(x, y, x, y + size / 4);
    ctx.closePath();
    ctx.fill();
  }

  // Initialize BG particles
  for (let i = 0; i < totalBgParticles; i++) {
    bgParticles.push(new BackgroundParticle());
  }

  function animateBackground() {
    bgCtx.clearRect(0, 0, width, height);
    
    // Redraw radial dark sky background (backup for browser styling lag)
    const skyGrad = bgCtx.createRadialGradient(width/2, height/2, 10, width/2, height/2, width*0.8);
    skyGrad.addColorStop(0, '#24051a');
    skyGrad.addColorStop(1, '#0a030a');
    bgCtx.fillStyle = skyGrad;
    bgCtx.fillRect(0, 0, width, height);
    
    bgParticles.forEach(p => {
      p.update();
      p.draw();
    });
    
    requestAnimationFrame(animateBackground);
  }
  
  animateBackground();


  // --- 7. Interactive Cursor Trail (Glowing Hearts) ---
  const cursorParticles = [];
  const cursorColors = ['#ff2e93', '#ff7ebb', '#ffd700', '#9d4edd', '#ff85a1'];

  class CursorParticle {
    constructor(x, y) {
      this.x = x;
      this.y = y;
      this.size = Math.random() * 6 + 4; // size 4px to 10px
      this.speedX = Math.random() * 2 - 1; // spread direction
      this.speedY = Math.random() * -2 - 1.5; // fly upwards
      this.opacity = 1.0;
      this.color = cursorColors[Math.floor(Math.random() * cursorColors.length)];
      this.life = 1.0;
      this.decay = Math.random() * 0.02 + 0.015;
    }

    update() {
      this.x += this.speedX;
      this.y += this.speedY;
      this.opacity -= this.decay;
      if (this.opacity < 0) this.opacity = 0;
    }

    draw() {
      cursorCtx.save();
      cursorCtx.globalAlpha = this.opacity;
      cursorCtx.shadowBlur = 10;
      cursorCtx.shadowColor = this.color;
      drawCanvasHeart(cursorCtx, this.x, this.y, this.size, this.color);
      cursorCtx.restore();
    }
  }

  // Track Mouse movement
  window.addEventListener('mousemove', (e) => {
    // Only spawn cursor particles occasionally to save performance
    if (Math.random() < 0.4) {
      cursorParticles.push(new CursorParticle(e.clientX, e.clientY));
    }
  });

  // Track Touch drag on mobile
  window.addEventListener('touchmove', (e) => {
    if (e.touches.length > 0 && Math.random() < 0.45) {
      const touch = e.touches[0];
      cursorParticles.push(new CursorParticle(touch.clientX, touch.clientY));
    }
  });

  function animateCursorTrail() {
    cursorCtx.clearRect(0, 0, width, height);
    
    for (let i = cursorParticles.length - 1; i >= 0; i--) {
      const p = cursorParticles[i];
      p.update();
      if (p.opacity <= 0) {
        cursorParticles.splice(i, 1);
      } else {
        p.draw();
      }
    }
    requestAnimationFrame(animateCursorTrail);
  }
  
  animateCursorTrail();


  // --- 8. Climax Canvas Effects (Fireworks & Confetti) ---
  let isClimaxActive = false;
  const fireworks = [];
  const fwParticles = [];
  const confettis = [];
  const climaxColors = ['#ff2e93', '#ffea00', '#00f5d4', '#7b2cbf', '#ff5400', '#ffd700', '#f72585'];

  class Firework {
    constructor() {
      this.startX = Math.random() * (width - 150) + 75;
      this.startY = height + 10;
      this.targetY = Math.random() * (height * 0.5) + 80;
      
      this.x = this.startX;
      this.y = this.startY;
      
      this.speed = Math.random() * 5 + 8;
      this.angle = Math.atan2(this.targetY - this.startY, 0); // straight up
      
      this.trail = [];
      this.trailLength = 6;
      this.exploded = false;
      this.color = climaxColors[Math.floor(Math.random() * climaxColors.length)];
    }

    update() {
      // Record coordinates for glowing tail
      this.trail.push({ x: this.x, y: this.y });
      if (this.trail.length > this.trailLength) {
        this.trail.shift();
      }

      // Fly upwards
      this.y -= this.speed;

      // Check explosion height
      if (this.y <= this.targetY) {
        this.exploded = true;
        this.explode();
      }
    }

    explode() {
      const particleCount = Math.floor(Math.random() * 60) + 70;
      for (let i = 0; i < particleCount; i++) {
        fwParticles.push(new FireworkParticle(this.x, this.y, this.color));
      }
    }

    draw() {
      if (this.trail.length === 0) return;
      
      fwCtx.save();
      fwCtx.strokeStyle = this.color;
      fwCtx.lineWidth = 3;
      fwCtx.shadowBlur = 10;
      fwCtx.shadowColor = this.color;
      
      fwCtx.beginPath();
      fwCtx.moveTo(this.trail[0].x, this.trail[0].y);
      for (let i = 1; i < this.trail.length; i++) {
        fwCtx.lineTo(this.trail[i].x, this.trail[i].y);
      }
      fwCtx.stroke();
      fwCtx.restore();
    }
  }

  class FireworkParticle {
    constructor(x, y, color) {
      this.x = x;
      this.y = y;
      this.color = color;
      
      const angle = Math.random() * Math.PI * 2;
      const speed = Math.random() * 6 + 2;
      
      this.vx = Math.cos(angle) * speed;
      this.vy = Math.sin(angle) * speed;
      
      this.gravity = 0.08;
      this.friction = 0.96;
      this.opacity = 1.0;
      this.decay = Math.random() * 0.015 + 0.008;
      this.size = Math.random() * 2 + 1.5;
    }

    update() {
      this.vx *= this.friction;
      this.vy *= this.friction;
      this.vy += this.gravity;
      
      this.x += this.vx;
      this.y += this.vy;
      this.opacity -= this.decay;
    }

    draw() {
      fwCtx.save();
      fwCtx.globalAlpha = this.opacity;
      fwCtx.shadowBlur = 8;
      fwCtx.shadowColor = this.color;
      fwCtx.fillStyle = this.color;
      
      fwCtx.beginPath();
      fwCtx.arc(this.x, this.y, this.size, 0, Math.PI * 2);
      fwCtx.fill();
      fwCtx.restore();
    }
  }

  class Confetti {
    constructor(x, y, isBlast = false) {
      this.x = x;
      this.y = y;
      this.size = Math.random() * 8 + 5;
      
      if (isBlast) {
        // Explode outward
        const angle = Math.random() * Math.PI * 2;
        const speed = Math.random() * 8 + 3;
        this.vx = Math.cos(angle) * speed;
        this.vy = Math.sin(angle) * speed;
      } else {
        // Fall down gently from top
        this.vx = Math.random() * 2 - 1;
        this.vy = Math.random() * 3 + 2;
      }

      this.color = climaxColors[Math.floor(Math.random() * climaxColors.length)];
      this.rotation = Math.random() * 360;
      this.rotationSpeed = Math.random() * 4 - 2;
      this.gravity = 0.08;
      this.opacity = 1.0;
      this.decay = isBlast ? 0.01 : 0.002;
    }

    update() {
      this.vy += this.gravity;
      this.x += this.vx;
      this.y += this.vy;
      this.rotation += this.rotationSpeed;
      if (this.opacity > 0) this.opacity -= this.decay;
    }

    draw() {
      fwCtx.save();
      fwCtx.globalAlpha = Math.max(0, this.opacity);
      fwCtx.fillStyle = this.color;
      fwCtx.translate(this.x, this.y);
      fwCtx.rotate(this.rotation * Math.PI / 180);
      
      // Draw rectangular confetti piece
      fwCtx.fillRect(-this.size/2, -this.size/2, this.size, this.size/2);
      fwCtx.restore();
    }
  }

  // Create explicit confetti burst
  function createConfettiBlast(count, x, y) {
    for (let i = 0; i < count; i++) {
      confettis.push(new Confetti(x, y, true));
    }
  }

  let fireworkSpawnTimer = null;
  let confettiSpawnTimer = null;

  function startClimaxEffects() {
    isClimaxActive = true;
    fireworks.length = 0;
    fwParticles.length = 0;
    confettis.length = 0;

    // Launch a pair of initial fireworks
    fireworks.push(new Firework());
    fireworks.push(new Firework());
    createConfettiBlast(80, width/2, height/2);

    // Loop spawners
    fireworkSpawnTimer = setInterval(() => {
      if (fireworks.length < 5) {
        fireworks.push(new Firework());
      }
    }, 900);

    confettiSpawnTimer = setInterval(() => {
      // Spawn falling confetti from the top screen edge
      if (confettis.length < 150) {
        confettis.push(new Confetti(Math.random() * width, -10, false));
      }
    }, 150);
  }

  function stopClimaxEffects() {
    isClimaxActive = false;
    if (fireworkSpawnTimer) clearInterval(fireworkSpawnTimer);
    if (confettiSpawnTimer) clearInterval(confettiSpawnTimer);
    fireworks.length = 0;
    fwParticles.length = 0;
    confettis.length = 0;
    fwCtx.clearRect(0, 0, width, height);
  }

  // Fireworks frame rendering loop
  function renderFireworksFrame() {
    if (!isClimaxActive) {
      requestAnimationFrame(renderFireworksFrame);
      return;
    }

    // Semi-transparent clearing for motion blur trailing effect
    fwCtx.fillStyle = 'rgba(0, 0, 0, 0.15)';
    fwCtx.fillRect(0, 0, width, height);

    // Update & draw fireworks
    for (let i = fireworks.length - 1; i >= 0; i--) {
      const fw = fireworks[i];
      fw.update();
      fw.draw();
      if (fw.exploded) {
        fireworks.splice(i, 1);
      }
    }

    // Update & draw firework fragments
    for (let i = fwParticles.length - 1; i >= 0; i--) {
      const p = fwParticles[i];
      p.update();
      if (p.opacity <= 0) {
        fwParticles.splice(i, 1);
      } else {
        p.draw();
      }
    }

    // Update & draw confetti flakes
    for (let i = confettis.length - 1; i >= 0; i--) {
      const c = confettis[i];
      c.update();
      if (c.opacity <= 0 || c.y > height + 20) {
        confettis.splice(i, 1);
      } else {
        c.draw();
      }
    }

    requestAnimationFrame(renderFireworksFrame);
  }
  
  renderFireworksFrame();

});
