import { evaluateChoice } from "./src/quizLogic.mjs";
import { damageBoss, BOSS_DAMAGE_PER_HIT, attackTypeForLevel, loseHeroLife, MAX_HERO_LIVES } from "./src/bossLogic.mjs";

const NEXT_LEVEL_DELAY_MS = 2200;
const HERO_RECOVERY_DELAY_MS = 1500;
const BOSS_ATTACK_DURATION_MS = 950;
const MUSIC_FALLBACK_URL = "https://d2oir5eh8rty2e.cloudfront.net/assets/sounds/uploaded/444931e8cfcc4a4d9d4f3862d2e1fa97.mp3";
const SFX_FALLBACKS = {
  swordAttackSfx: "https://d2oir5eh8rty2e.cloudfront.net/assets/sounds/uploaded/d18577df06544b2ebd3d6aa562246d7b.mp3",
  laserAttackSfx: "https://d2oir5eh8rty2e.cloudfront.net/assets/sounds/uploaded/ee91ff9880b24896bf3ad1e40cd720fe.mp3",
  scamAttackSfx: "https://d2oir5eh8rty2e.cloudfront.net/assets/sounds/uploaded/6b4e5cc2348747e28de742c7ac46c453.mp3"
};
const soundPlayers = Object.create(null);
let activeSessionId = 0;
let advanceTimer = null;
let recoveryTimer = null;
let bossAttackTimer = null;
let backgroundMusic = null;
let musicEnabled = true;
let activeMusicControl = null;
let activeMusicControlIsEditor = false;
const DEFAULT_QUESTION = {
  lead: "Anda menerima mesej daripada nombor tidak dikenali:",
  message: "“Tahniah! Anda menang telefon. Klik pautan ini sekarang.”",
  prompt: "Apakah tindakan paling selamat?",
  answers: [
    "Klik pautan itu untuk menuntut hadiah",
    "Jangan klik; tunjukkan mesej itu kepada orang dewasa yang dipercayai",
    "Balas dengan nombor kad pengenalan",
    "Majukan pautan itu kepada rakan"
  ],
  correctIndex: 1,
  explanations: [
    "Pautan hadiah yang tidak dijangka daripada pengirim tidak dikenali mungkin membawa kepada penipuan atau laman berbahaya.",
    "Bagus! Jangan klik pautan itu. Minta bantuan orang dewasa yang dipercayai untuk menyemak mesej tersebut.",
    "Jangan kongsi maklumat peribadi seperti nombor kad pengenalan; penipu boleh menyalahgunakannya.",
    "Memajukan pautan yang meragukan boleh menyebabkan orang lain turut terkena penipuan."
  ],
  correctExplanation: "Jangan klik pautan itu. Minta bantuan orang dewasa yang dipercayai untuk menyemak mesej tersebut."
};

function getQuestion(levelIndex = 0) {
  const firstLevel = window.gameConfig?.questionBank?.[levelIndex];
  if (firstLevel && Array.isArray(firstLevel.answers) && firstLevel.answers.length === 4
      && Array.isArray(firstLevel.explanations) && firstLevel.explanations.length === 4
      && Number.isInteger(firstLevel.correctIndex) && firstLevel.correctIndex >= 0 && firstLevel.correctIndex <= 3) {
    const title = String(firstLevel.title || "Mesej Misteri").replace(/\s*\(BOSS LEVEL\)/i, "");
    return {
      level: Number.isInteger(firstLevel.level) ? firstLevel.level : 1,
      title,
      lead: title.toLocaleUpperCase("ms"),
      message: "",
      prompt: firstLevel.prompt,
      answers: firstLevel.answers,
      correctIndex: firstLevel.correctIndex,
      explanations: firstLevel.explanations,
      correctExplanation: firstLevel.correctExplanation
    };
  }

  const configured = window.gameConfig?.prototypeQuestion;
  if (!configured || !Array.isArray(configured.answers) || configured.answers.length !== 4) return DEFAULT_QUESTION;
  if (!Array.isArray(configured.explanations) || configured.explanations.length !== 4) return DEFAULT_QUESTION;
  if (!Number.isInteger(configured.correctIndex) || configured.correctIndex < 0 || configured.correctIndex > 3) return DEFAULT_QUESTION;
  return configured;
}

function getLevelCount() {
  const bank = window.gameConfig?.questionBank;
  return Array.isArray(bank) && bank.length > 0 ? bank.length : 1;
}

function createElement(tag, className, text) {
  const element = document.createElement(tag);
  if (className) element.className = className;
  if (text !== undefined) element.textContent = text;
  return element;
}

function getArtUrl(assetId) {
  const fallback = {
    cyberHero: "https://d2oir5eh8rty2e.cloudfront.net/assets/images/6e4e0bb8c1d64e5b9a2df11ee48b6b44.webp",
    scamMaster: "https://d2oir5eh8rty2e.cloudfront.net/assets/images/43254ebeb091442f8ab1e7f65029e286.webp",
    swordSlash: "https://d2oir5eh8rty2e.cloudfront.net/assets/images/bbdbef5792b445709a1b404958001536.webp",
    laserBlast: "https://d2oir5eh8rty2e.cloudfront.net/assets/images/916d5c75967c4c11805a6f9f27f7b82a.webp",
    scamBolt: "https://d2oir5eh8rty2e.cloudfront.net/assets/images/39a235e5b55844e7806c022f30465e1f.webp"
  };
  try {
    return window.lib?.getAsset?.(assetId)?.url || fallback[assetId];
  } catch {
    return fallback[assetId];
  }
}

function updateMusicControl(button = activeMusicControl, isEditor = activeMusicControlIsEditor) {
  if (!button) return;
  const isPlaying = musicEnabled && backgroundMusic && !backgroundMusic.paused;
  button.disabled = isEditor;
  button.classList.toggle("is-playing", Boolean(isPlaying));
  button.classList.toggle("is-muted", !musicEnabled);
  button.setAttribute("aria-pressed", String(Boolean(isPlaying)));
  const label = button.querySelector(".music-label");
  const icon = button.querySelector(".music-icon");
  if (label) label.textContent = isEditor ? "PRATONTON" : isPlaying ? "MUZIK HIDUP" : musicEnabled ? "MULA MUZIK" : "MUZIK MATI";
  if (icon) icon.textContent = isPlaying ? "♫" : musicEnabled ? "♪" : "×";
  button.setAttribute("aria-label", isEditor ? "Muzik dimainkan dalam mod permainan" : isPlaying ? "Matikan muzik" : "Hidupkan muzik");
}

function ensureMusicPlayer() {
  if (backgroundMusic) return backgroundMusic;
  let assetUrl = "";
  try {
    assetUrl = window.lib?.getAsset?.("adventureMusic")?.url || "";
  } catch {
    assetUrl = "";
  }
  backgroundMusic = document.createElement("audio");
  backgroundMusic.src = assetUrl || MUSIC_FALLBACK_URL;
  backgroundMusic.loop = true;
  backgroundMusic.volume = 0.24;
  backgroundMusic.preload = "auto";
  backgroundMusic.setAttribute("playsinline", "");
  backgroundMusic.style.display = "none";
  backgroundMusic.addEventListener("play", () => updateMusicControl());
  backgroundMusic.addEventListener("pause", () => updateMusicControl());
  document.body.append(backgroundMusic);
  return backgroundMusic;
}

function startBackgroundMusic() {
  if (!musicEnabled) return;
  const player = ensureMusicPlayer();
  const playRequest = player.play();
  if (playRequest && typeof playRequest.catch === "function") {
    playRequest.catch(() => updateMusicControl());
  }
  updateMusicControl();
}

function toggleBackgroundMusic() {
  if (musicEnabled && backgroundMusic && !backgroundMusic.paused) {
    musicEnabled = false;
    backgroundMusic.pause();
  } else {
    musicEnabled = true;
    startBackgroundMusic();
  }
  updateMusicControl();
}

function cacheAttackSounds() {
  for (const assetId of Object.keys(SFX_FALLBACKS)) {
    if (soundPlayers[assetId]) continue;
    let assetUrl = "";
    try {
      assetUrl = window.lib?.getAsset?.(assetId)?.url || "";
    } catch {
      assetUrl = "";
    }
    const player = document.createElement("audio");
    player.src = assetUrl || SFX_FALLBACKS[assetId];
    player.preload = "auto";
    player.loop = false;
    player.volume = 0.62;
    player.style.display = "none";
    document.body.append(player);
    soundPlayers[assetId] = player;
  }
}

function playAttackSound(assetId) {
  const player = soundPlayers[assetId];
  if (!player) return;
  player.pause();
  if (player.readyState > 0) player.currentTime = 0;
  const playRequest = player.play();
  if (playRequest && typeof playRequest.catch === "function") playRequest.catch(() => {});
}

function createEffectImage(assetId, className) {
  const image = document.createElement("img");
  image.className = `attack-effect ${className}`;
  image.src = getArtUrl(assetId);
  image.alt = "";
  image.setAttribute("aria-hidden", "true");
  image.decoding = "async";
  return image;
}

function triggerScamMasterAttack(stage, sessionId) {
  if (bossAttackTimer !== null) window.clearTimeout(bossAttackTimer);
  stage.classList.remove("is-boss-attacking");
  void stage.offsetWidth;
  stage.classList.add("is-boss-attacking");
  playAttackSound("scamAttackSfx");
  window.lib?.haptics.play("thud");
  bossAttackTimer = window.setTimeout(() => {
    if (sessionId !== activeSessionId) return;
    stage.classList.remove("is-boss-attacking");
    bossAttackTimer = null;
  }, BOSS_ATTACK_DURATION_MS);
}

function renderQuiz(root, mode, progress = {}) {
  const totalLevels = getLevelCount();
  const levelIndex = Math.min(progress.levelIndex ?? 0, totalLevels - 1);
  const question = getQuestion(levelIndex);
  const currentLevel = question.level ?? levelIndex + 1;
  const isFinalLevel = levelIndex >= totalLevels - 1;
  const sessionId = progress.sessionId ?? activeSessionId;
  let bossHealth = progress.bossHealth ?? 100;
  let heroLives = progress.heroLives ?? MAX_HERO_LIVES;
  let isRecovering = false;
  const isEditor = mode === "edit";
  root.replaceChildren();

  const screen = createElement("section", "screen");
  screen.setAttribute("aria-label", "Soalan keselamatan siber");

  const header = createElement("header", "brand-row");
  const lockup = createElement("div", "brand-lockup");
  lockup.append(
    createElement("span", "brand-title", "CYBER HERO"),
    createElement("span", "brand-subtitle", "PENGEMBARAAN DIGITAL")
  );
  header.append(lockup);
  const musicToggle = createElement("button", "music-toggle");
  musicToggle.type = "button";
  musicToggle.append(
    createElement("span", "music-icon", "♪"),
    createElement("span", "music-label", "MULA MUZIK")
  );
  musicToggle.addEventListener("click", toggleBackgroundMusic);
  header.append(musicToggle);
  activeMusicControl = musicToggle;
  activeMusicControlIsEditor = isEditor;
  updateMusicControl(musicToggle, isEditor);

  // Generated character art replaces the original flat logo placeholder.
  const characterStage = createElement("section", "character-stage");
  characterStage.setAttribute("aria-label", "Pewira berdepan bos jahat Scam Master");
  const heroFigure = createElement("figure", "character-figure hero-figure");
  const heroImage = document.createElement("img");
  heroImage.src = getArtUrl("cyberHero");
  heroImage.alt = "Pewira Cyber Hero memegang pedang cahaya dan pistol laser";
  heroImage.decoding = "async";
  heroFigure.append(heroImage, createElement("figcaption", "character-name", "PEWIRA"));

  const bossFigure = createElement("figure", "character-figure boss-figure");
  const bossImage = document.createElement("img");
  bossImage.src = getArtUrl("scamMaster");
  bossImage.alt = "Scam Master, bos jahat digital berjubah ungu";
  bossImage.decoding = "async";
  bossFigure.append(bossImage, createElement("figcaption", "character-name", "SCAM MASTER"));

  const duelMark = createElement("span", "duel-mark", "LAWAN");
  duelMark.setAttribute("aria-hidden", "true");
  const swordEffect = createEffectImage("swordSlash", "sword-slash-effect");
  const laserEffect = createEffectImage("laserBlast", "laser-blast-effect");
  const scamBoltEffect = createEffectImage("scamBolt", "scam-bolt-effect");
  characterStage.append(heroFigure, duelMark, bossFigure, swordEffect, laserEffect, scamBoltEffect);

  const combatStatus = createElement("div", "combat-status");
  const heroHealthPanel = createElement("section", "hero-health");
  const heroHealthHeading = createElement("div", "hero-health-heading");
  heroHealthHeading.append(
    createElement("span", "hero-health-label", "NYAWA PEWIRA"),
    createElement("span", "hero-lives-value", `${heroLives} / ${MAX_HERO_LIVES}`)
  );
  const heroHearts = createElement("div", "hero-hearts");
  heroHearts.setAttribute("aria-hidden", "true");
  for (let index = 0; index < MAX_HERO_LIVES; index += 1) {
    heroHearts.append(createElement("span", "hero-heart", "♥"));
  }
  heroHealthPanel.append(heroHealthHeading, heroHearts);
  const heroLivesValue = heroHealthHeading.querySelector(".hero-lives-value");
  function updateHeroLivesDisplay() {
    const safeLives = Math.max(0, Math.min(MAX_HERO_LIVES, heroLives));
    heroLivesValue.textContent = `${safeLives} / ${MAX_HERO_LIVES}`;
    heroHealthPanel.setAttribute("aria-label", `Nyawa pewira: ${safeLives} daripada ${MAX_HERO_LIVES}`);
    heroHearts.querySelectorAll(".hero-heart").forEach((heart, index) => {
      heart.classList.toggle("is-lost", index >= safeLives);
    });
  }
  updateHeroLivesDisplay();

  const bossHealthPanel = createElement("section", "boss-health");
  bossHealthPanel.setAttribute("aria-label", "Nyawa Scam Master");
  const healthHeading = createElement("div", "boss-health-heading");
  healthHeading.append(
    createElement("span", "boss-health-label", "NYAWA SCAM MASTER"),
    createElement("span", "boss-health-value", `${Math.round(bossHealth)}%`)
  );
  const bossHealthTrack = createElement("div", "boss-health-track");
  bossHealthTrack.setAttribute("role", "progressbar");
  bossHealthTrack.setAttribute("aria-label", "Nyawa bos");
  bossHealthTrack.setAttribute("aria-valuemin", "0");
  bossHealthTrack.setAttribute("aria-valuemax", "100");
  bossHealthTrack.setAttribute("aria-valuenow", String(Math.round(bossHealth)));
  const bossHealthFill = createElement("span", "boss-health-fill");
  bossHealthFill.style.width = `${Math.round(bossHealth)}%`;
  bossHealthTrack.append(bossHealthFill);
  bossHealthPanel.append(healthHeading, bossHealthTrack);
  const bossHealthValue = healthHeading.querySelector(".boss-health-value");
  if (bossHealth <= 30) bossHealthPanel.classList.add("is-low");
  combatStatus.append(heroHealthPanel, bossHealthPanel);
  screen.append(header, characterStage, combatStatus);

  if (isEditor) {
    const editorNote = createElement("aside", "editor-note", "Pratonton editor · pilihan jawapan dimatikan");
    editorNote.setAttribute("role", "note");
    screen.append(editorNote);
  }

  const card = createElement("article", "question-card");
  const levelProgress = createElement("div", "level-progress");
  const levelProgressLabel = createElement("span", "level-progress-label", `TAHAP ${currentLevel} / ${totalLevels}`);
  const levelProgressTrack = createElement("div", "level-progress-track");
  levelProgressTrack.setAttribute("role", "progressbar");
  levelProgressTrack.setAttribute("aria-label", "Kemajuan tahap");
  levelProgressTrack.setAttribute("aria-valuemin", "1");
  levelProgressTrack.setAttribute("aria-valuemax", String(totalLevels));
  levelProgressTrack.setAttribute("aria-valuenow", String(currentLevel));
  const levelProgressFill = createElement("span", "level-progress-fill");
  levelProgressFill.style.width = `${(currentLevel / totalLevels) * 100}%`;
  levelProgressTrack.append(levelProgressFill);
  levelProgress.append(levelProgressLabel, levelProgressTrack);
  card.append(levelProgress);
  card.append(createElement("p", "question-kicker", "UJIAN KESELAMATAN SIBER"));
  if (question.lead) card.append(createElement("p", "question-lead", question.lead));
  if (question.message) card.append(createElement("blockquote", "question-message", question.message));
  card.append(createElement("h1", "question-prompt", question.prompt));

  const answers = createElement("div", "options");
  answers.setAttribute("role", "group");
  answers.setAttribute("aria-label", "Pilihan jawapan");
  const optionButtons = question.answers.map((answer, index) => {
    const button = createElement("button", "answer-button");
    button.type = "button";
    button.disabled = isEditor;
    button.setAttribute("aria-pressed", "false");
    const letter = createElement("span", "answer-letter", String.fromCharCode(65 + index));
    letter.setAttribute("aria-hidden", "true");
    const copy = createElement("span", "answer-copy", answer);
    button.append(letter, copy);
    button.addEventListener("click", () => {
      if (isEditor || isRecovering) return;
      if (musicEnabled) startBackgroundMusic();
      const result = evaluateChoice(question, index);
      optionButtons.forEach((item) => {
        item.classList.remove("is-wrong", "is-right");
        item.setAttribute("aria-pressed", "false");
      });
      button.classList.add(result.correct ? "is-right" : "is-wrong");
      button.setAttribute("aria-pressed", "true");

      feedback.hidden = false;
      feedback.classList.toggle("is-correct", result.correct);
      feedbackIcon.textContent = result.correct ? "✓" : "↻";
      const attackType = attackTypeForLevel(currentLevel);
      const attackName = attackType === "sword" ? "Tebasan pedang" : "Letusan laser";
      feedbackTitle.textContent = result.correct
        ? (isFinalLevel ? `${attackName}! Scam Master ditewaskan!` : `${attackName} tepat! Tahap seterusnya…`)
        : "Belum tepat — cuba lagi!";
      feedbackCopy.textContent = result.correct
        ? `${result.explanation} Nyawa Scam Master berkurang.`
        : result.explanation;
      card.classList.toggle("is-correct", result.correct);
      if (result.correct) {
        instruction.textContent = isFinalLevel ? "SERANGAN AKHIR" : "TAHAP SETERUSNYA DALAM SEKEJAP";
        bossHealth = damageBoss(bossHealth, BOSS_DAMAGE_PER_HIT);
        const healthPercent = Math.round(bossHealth);
        bossHealthFill.style.width = `${healthPercent}%`;
        bossHealthTrack.setAttribute("aria-valuenow", String(healthPercent));
        bossHealthValue.textContent = `${healthPercent}%`;
        bossHealthPanel.classList.toggle("is-low", healthPercent <= 30);
        characterStage.classList.remove("is-attacking", "attack-sword", "attack-laser");
        void characterStage.offsetWidth;
        characterStage.classList.add(`attack-${attackType}`, "is-attacking");
        if (bossAttackTimer !== null) window.clearTimeout(bossAttackTimer);
        bossAttackTimer = null;
        characterStage.classList.remove("is-boss-attacking");
        playAttackSound(attackType === "sword" ? "swordAttackSfx" : "laserAttackSfx");
        window.lib?.haptics.play("thud");
        optionButtons.forEach((item) => { item.disabled = true; });

        advanceTimer = window.setTimeout(() => {
          if (sessionId !== activeSessionId) return;
          advanceTimer = null;
          if (isFinalLevel) {
            instruction.textContent = "SEMUA TAHAP SELESAI";
            instruction.classList.add("is-finished");
            feedbackTitle.textContent = "Scam Master ditewaskan!";
            feedbackCopy.textContent = `${result.explanation} Semua ${totalLevels} tahap selesai.`;
          } else {
            renderQuiz(root, mode, { levelIndex: levelIndex + 1, bossHealth, heroLives, sessionId });
          }
        }, NEXT_LEVEL_DELAY_MS);
      } else {
        heroLives = loseHeroLife(heroLives);
        updateHeroLivesDisplay();
        triggerScamMasterAttack(characterStage, sessionId);
        feedbackTitle.textContent = heroLives === 0
          ? "Nyawa habis! Pewira sedang pulih…"
          : "Belum tepat — Scam Master menyerang!";
        feedbackCopy.textContent = `${result.explanation} Nyawa pewira berkurang.`;
        if (heroLives === 0) {
          isRecovering = true;
          optionButtons.forEach((item) => { item.disabled = true; });
          feedbackCopy.textContent = `${result.explanation} Pewira akan pulih sebentar lagi.`;
          recoveryTimer = window.setTimeout(() => {
            if (sessionId !== activeSessionId) return;
            recoveryTimer = null;
            isRecovering = false;
            heroLives = MAX_HERO_LIVES;
            updateHeroLivesDisplay();
            optionButtons.forEach((item) => {
              item.disabled = false;
              item.classList.remove("is-wrong", "is-right");
              item.setAttribute("aria-pressed", "false");
            });
            feedbackTitle.textContent = "Nyawa pulih! Cuba lagi.";
            feedbackCopy.textContent = `${result.explanation} Pewira sudah pulih semula.`;
          }, HERO_RECOVERY_DELAY_MS);
        }
      }
    });
    return button;
  });
  optionButtons.forEach((button) => answers.append(button));
  card.append(answers);

  const feedback = createElement("section", "feedback");
  feedback.hidden = true;
  feedback.setAttribute("aria-live", "polite");
  feedback.setAttribute("aria-atomic", "true");
  const feedbackIcon = createElement("span", "feedback-icon");
  feedbackIcon.setAttribute("aria-hidden", "true");
  const feedbackText = createElement("div", "feedback-text");
  const feedbackTitle = createElement("p", "feedback-title");
  const feedbackCopy = createElement("p", "feedback-copy");
  feedbackText.append(feedbackTitle, feedbackCopy);
  feedback.append(feedbackIcon, feedbackText);
  card.append(feedback);

  screen.append(card);
  const instruction = createElement("p", "instruction", isEditor ? "PRATONTON SAHAJA" : "PILIH SATU JAWAPAN");
  screen.append(instruction);
  root.append(screen);
}

/**
 * Astrocade entry point. Play mode runs the 10-question progression;
 * edit mode is a non-interactive preview.
 */
function run(mode) {
  let root = document.getElementById("app");
  if (!root) {
    root = document.createElement("main");
    root.id = "app";
    document.body.append(root);
  }
  if (advanceTimer !== null) window.clearTimeout(advanceTimer);
  if (recoveryTimer !== null) window.clearTimeout(recoveryTimer);
  if (bossAttackTimer !== null) window.clearTimeout(bossAttackTimer);
  if (mode === "edit") {
    if (backgroundMusic && !backgroundMusic.paused) backgroundMusic.pause();
    for (const player of Object.values(soundPlayers)) player.pause();
  } else {
    cacheAttackSounds();
  }
  advanceTimer = null;
  recoveryTimer = null;
  bossAttackTimer = null;
  activeSessionId += 1;
  renderQuiz(root, mode, { levelIndex: 0, bossHealth: 100, heroLives: MAX_HERO_LIVES, sessionId: activeSessionId });
}

window.run = run;
run('play');
