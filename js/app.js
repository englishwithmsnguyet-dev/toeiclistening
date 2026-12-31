// Web Audio API Sound Effects Helper
window.SoundEffects = {
    audioCtx: null,

    init() {
        if (!this.audioCtx) {
            const AudioCtx = window.AudioContext || window.webkitAudioContext;
            if (AudioCtx) {
                this.audioCtx = new AudioCtx();
            }
        }
    },

    unlock() {
        this.init();
        if (this.audioCtx && this.audioCtx.state === 'suspended') {
            this.audioCtx.resume().catch(() => {});
        }
    },

    withActiveContext(fn) {
        try {
            this.init();
            if (!this.audioCtx) return;
            if (this.audioCtx.state === 'suspended') {
                this.audioCtx.resume().then(() => {
                    fn(this.audioCtx);
                }).catch(() => {
                    fn(this.audioCtx);
                });
            } else {
                fn(this.audioCtx);
            }
        } catch(e) {
            console.log("SFX error:", e);
        }
    },

    playCorrect() {
        this.withActiveContext(ctx => {
            const now = ctx.currentTime;
            
            // Bright cheerful major triad arpeggio: C5 (523Hz) -> E5 (659Hz) -> G5 (784Hz) -> C6 (1046Hz)
            const notes = [
                { freq: 523.25, time: now + 0.00, dur: 0.12 },
                { freq: 659.25, time: now + 0.07, dur: 0.14 },
                { freq: 783.99, time: now + 0.14, dur: 0.16 },
                { freq: 1046.50, time: now + 0.21, dur: 0.38 }
            ];
            
            notes.forEach(n => {
                const osc = ctx.createOscillator();
                const gain = ctx.createGain();
                
                osc.type = 'triangle';
                osc.frequency.setValueAtTime(n.freq, n.time);
                
                gain.gain.setValueAtTime(0, n.time);
                gain.gain.linearRampToValueAtTime(0.32, n.time + 0.02);
                gain.gain.exponentialRampToValueAtTime(0.0001, n.time + n.dur);
                
                osc.connect(gain);
                gain.connect(ctx.destination);
                
                osc.start(n.time);
                osc.stop(n.time + n.dur + 0.05);
            });
        });
    },

    playWrong() {
        this.withActiveContext(ctx => {
            const now = ctx.currentTime;
            
            // Soft two-tone low buzzer: 210Hz -> 135Hz then 170Hz -> 100Hz
            const beeps = [
                { startFreq: 210, endFreq: 135, time: now + 0.00, dur: 0.14 },
                { startFreq: 170, endFreq: 100, time: now + 0.16, dur: 0.22 }
            ];
            
            beeps.forEach(b => {
                const osc = ctx.createOscillator();
                const gain = ctx.createGain();
                const filter = ctx.createBiquadFilter();
                
                osc.type = 'sawtooth';
                filter.type = 'lowpass';
                filter.frequency.setValueAtTime(450, b.time);
                
                osc.frequency.setValueAtTime(b.startFreq, b.time);
                osc.frequency.exponentialRampToValueAtTime(b.endFreq, b.time + b.dur);
                
                gain.gain.setValueAtTime(0, b.time);
                gain.gain.linearRampToValueAtTime(0.28, b.time + 0.02);
                gain.gain.exponentialRampToValueAtTime(0.0001, b.time + b.dur);
                
                osc.connect(filter);
                filter.connect(gain);
                gain.connect(ctx.destination);
                
                osc.start(b.time);
                osc.stop(b.time + b.dur + 0.05);
            });
        });
    }
};
var SoundEffects = window.SoundEffects;

// Unlock audio context on user interaction
if (typeof document !== 'undefined') {
    ['click', 'touchstart', 'keydown'].forEach(evt => {
        document.addEventListener(evt, () => {
            if (window.SoundEffects) window.SoundEffects.unlock();
        }, { once: true, passive: true });
    });
}



// Helper to play an authentic audio file (e.g., TOEIC studio recordings)
window.playAudioFile = function(url, event) {
    if (event) event.stopPropagation();
    if (!url) return;
    if (!window._globalAudioPlayer) {
        window._globalAudioPlayer = new Audio();
    }
    window._globalAudioPlayer.src = url;
    window._globalAudioPlayer.currentTime = 0;
    window._globalAudioPlayer.play().catch(e => console.log('Audio playback error:', e));
};

// Smart, natural audio player for English vocabulary
window.playTTS = function(text, event, customRate = null) {
    if (event && event.stopPropagation) event.stopPropagation(); // prevent triggering row click
    
    // Clean text: strip HTML, phonetic slashes /.../, parenthesized text (...), colons, etc.
    let cleanText = (text || '')
        .replace(/<[^>]+>/g, '')
        .replace(/\/[^\/]+\//g, '')
        .replace(/\([^)]*\)/g, '')
        .replace(/\//g, ', ')
        .replace(/[:\-–—\.]/g, ' ')
        .replace(/\s+/g, ' ')
        .trim();
        
    if (!cleanText) return;

    const rateVal = customRate || 0.95;

    // Helper: speech synthesis with best natural English voice
    const speakWithNaturalTTS = (phrase) => {
        if (!('speechSynthesis' in window)) return;
        window.speechSynthesis.cancel();
        
        const utterance = new SpeechSynthesisUtterance(phrase);
        utterance.lang = 'en-US';
        
        const applyVoiceAndSpeak = () => {
            const voices = window.speechSynthesis.getVoices();
            if (voices && voices.length > 0) {
                // Score voices by naturalness & human-like quality
                const scoreVoice = (v) => {
                    const name = (v.name || '').toLowerCase();
                    const lang = (v.lang || '').toLowerCase();
                    let score = 0;
                    
                    if (lang === 'en-us') score += 50;
                    else if (lang.startsWith('en')) score += 20;
                    else score -= 200; // Strictly penalize non-English voices
                    
                    // Prioritize Premium / Enhanced / Natural / Neural voices
                    if (name.includes('premium')) score += 120;
                    if (name.includes('enhanced')) score += 100;
                    if (name.includes('natural')) score += 90;
                    if (name.includes('neural')) score += 90;
                    if (name.includes('online')) score += 50;
                    if (name.includes('siri')) score += 60;
                    
                    // Specific modern human-sounding voices
                    if (name.includes('ava') || name.includes('zoe') || name.includes('evan') || name.includes('nathan')) score += 40;
                    if (name.includes('google us english') || (name.includes('google') && lang.includes('en'))) score += 35;
                    if (name.includes('jenny') || name.includes('guy') || name.includes('aria')) score += 35;
                    if (name.includes('tom') || name.includes('oliver') || name.includes('allison') || name.includes('serena')) score += 25;
                    
                    // Deprioritize older robotic synthesizers but keep positive
                    if (name.includes('samantha')) score += 15;
                    if (name.includes('alex')) score += 10;
                    if (name.includes('compact')) score -= 10;
                    
                    return score;
                };
                
                // Strictly select English voices only
                const enVoices = [...voices].filter(v => v.lang && v.lang.toLowerCase().startsWith('en')).sort((a, b) => scoreVoice(b) - scoreVoice(a));
                if (enVoices.length > 0) {
                    utterance.voice = enVoices[0];
                    utterance.lang = enVoices[0].lang || 'en-US';
                }
            }
            
            utterance.rate = rateVal;
            utterance.pitch = 1.0;

            if (window.speechSynthesis.paused) {
                window.speechSynthesis.resume();
            }
            window.speechSynthesis.speak(utterance);
        };

        if (window.speechSynthesis.getVoices().length === 0) {
            window.speechSynthesis.addEventListener('voiceschanged', applyVoiceAndSpeak, { once: true });
            setTimeout(() => {
                applyVoiceAndSpeak();
            }, 100);
        } else {
            applyVoiceAndSpeak();
        }
    };

    speakWithNaturalTTS(cleanText);
};

window.selectPracticeOption = function(el) {
    const container = el.closest('#practice-options-container');
    if (!container) return;
    if (container.getAttribute('data-checked') === 'true') return;
    
    const siblings = container.querySelectorAll('.practice-circle-opt');
    siblings.forEach(s => {
        s.classList.remove('selected');
    });
    
    el.classList.add('selected');
    
    // Automatically evaluate and reveal scripts upon selection
    window.evaluatePracticeContainer(container, el);
};

window.evaluatePracticeContainer = function(container, selectedEl) {
    if (!container) return;
    container.setAttribute('data-checked', 'true');
    
    const chosenOpt = selectedEl.getAttribute('data-option');
    const isChosenCorrect = selectedEl.getAttribute('data-correct') === 'true';
    
    // Play Sound Effect
    if (isChosenCorrect) {
        if (window.SoundEffects) window.SoundEffects.playCorrect();
    } else {
        if (window.SoundEffects) window.SoundEffects.playWrong();
    }
    
    // Update circle buttons
    const circles = container.querySelectorAll('.practice-circle-opt');
    let correctOpt = '';
    circles.forEach(btn => {
        const isCorrect = btn.getAttribute('data-correct') === 'true';
        if (isCorrect) correctOpt = btn.getAttribute('data-option');
        
        btn.style.cursor = 'default';
        btn.style.transform = 'none';
        
        if (isCorrect) {
            btn.style.backgroundColor = '#22c55e';
            btn.style.borderColor = '#16a34a';
            btn.style.color = '#ffffff';
            btn.style.boxShadow = '0 4px 14px rgba(34,197,94,0.35)';
        } else if (btn === selectedEl && !isCorrect) {
            btn.style.backgroundColor = '#ef4444';
            btn.style.borderColor = '#dc2626';
            btn.style.color = '#ffffff';
            btn.style.boxShadow = '0 4px 14px rgba(239,68,68,0.35)';
        } else {
            btn.style.backgroundColor = '#f1f5f9';
            btn.style.borderColor = '#cbd5e1';
            btn.style.color = '#94a3b8';
            btn.style.opacity = '0.55';
        }
    });
    
    // Update Result Message
    const resultMsg = document.getElementById('practice-result-msg');
    if (resultMsg) {
        if (isChosenCorrect) {
            resultMsg.innerHTML = `<span style="background: #dcfce7; color: #15803d; border: 2px solid #86efac; padding: 8px 20px; border-radius: 24px; font-weight: 800; font-size: 1.2rem; display: inline-flex; align-items: center; gap: 8px;">🎉 Chính xác! Đáp án đúng là (${correctOpt})</span>`;
        } else {
            resultMsg.innerHTML = `<span style="background: #fee2e2; color: #b91c1c; border: 2px solid #fca5a5; padding: 8px 20px; border-radius: 24px; font-weight: 800; font-size: 1.2rem; display: inline-flex; align-items: center; gap: 8px;">❌ Bạn chọn (${chosenOpt}) — Đáp án đúng là (${correctOpt})</span>`;
        }
    }
    
    // Update and reveal Transcript rows
    const transcriptBox = document.getElementById('practice-transcript-box');
    if (transcriptBox) {
        const rows = transcriptBox.querySelectorAll('.practice-transcript-row');
        rows.forEach(row => {
            const rowOpt = row.getAttribute('data-option');
            const isCorrect = row.getAttribute('data-correct') === 'true';
            const badgeTag = row.querySelector('.transcript-badge-tag');
            
            if (isCorrect) {
                row.style.backgroundColor = '#f0fdf4';
                row.style.borderColor = '#22c55e';
                row.style.boxShadow = '0 2px 8px rgba(34,197,94,0.1)';
                if (badgeTag) {
                    badgeTag.style.display = 'inline-flex';
                    badgeTag.style.backgroundColor = '#22c55e';
                    badgeTag.style.color = '#ffffff';
                    badgeTag.innerHTML = 'ĐÚNG ✔';
                }
            } else if (rowOpt === chosenOpt && !isCorrect) {
                row.style.backgroundColor = '#fef2f2';
                row.style.borderColor = '#ef4444';
                row.style.boxShadow = '0 2px 8px rgba(239,68,68,0.1)';
                if (badgeTag) {
                    badgeTag.style.display = 'inline-flex';
                    badgeTag.style.backgroundColor = '#ef4444';
                    badgeTag.style.color = '#ffffff';
                    badgeTag.innerHTML = 'BẠN ĐÃ CHỌN ✕';
                }
            } else {
                row.style.backgroundColor = '#ffffff';
                row.style.borderColor = '#e2e8f0';
                row.style.boxShadow = 'none';
                if (badgeTag) {
                    badgeTag.style.display = 'none';
                    badgeTag.innerHTML = '';
                }
            }
        });
        
        transcriptBox.style.display = 'flex';
    }
};

window.resetPracticeQuestion = function() {
    const container = document.getElementById('practice-options-container');
    if (!container) return;
    container.removeAttribute('data-checked');
    
    const circles = container.querySelectorAll('.practice-circle-opt');
    circles.forEach(btn => {
        btn.classList.remove('selected');
        btn.style.backgroundColor = '#ffffff';
        btn.style.borderColor = '#bfdbfe';
        btn.style.color = 'var(--accent-ink)';
        btn.style.boxShadow = '0 4px 12px rgba(37,99,235,0.08)';
        btn.style.opacity = '1';
        btn.style.cursor = 'pointer';
        btn.style.transform = '';
    });
    
    const transcriptBox = document.getElementById('practice-transcript-box');
    if (transcriptBox) {
        transcriptBox.style.display = 'none';
    }
    
    const resultMsg = document.getElementById('practice-result-msg');
    if (resultMsg) {
        resultMsg.innerHTML = '';
    }
};

window.checkPracticeAnswer = function(btn) {
    const container = document.getElementById('practice-options-container');
    if (!container) return;
    const selected = container.querySelector('.practice-circle-opt.selected');
    if (!selected) {
        alert("Vui lòng click chọn một vòng tròn đáp án (A, B, C hoặc D)!");
        return;
    }
    window.evaluatePracticeContainer(container, selected);
};

// -------------------------------------------------------------
// TOEIC Listening Platform - Core Application Logic
// Inspired by the Approved TOEIC Reading Premium Styling & Mechanics
// -------------------------------------------------------------

document.addEventListener("DOMContentLoaded", () => {
    // Web Audio API Sound Effects Helper (Uses global window.SoundEffects)
    const SoundEffects = window.SoundEffects;
    const LOCKED_SECTIONS = [
        "topic_01", "topic_02", "topic_03", "topic_04", "topic_05", "topic_06"
    ];

    // --- STUDENT ACCESS CONTROL (PHẠM THỊ THU TRANG & GENERAL PERMISSIONS) ---
    function normalizeVietnameseName(str) {
        if (!str) return '';
        return str
            .trim()
            .toLowerCase()
            .replace(/[-_]+/g, ' ')
            .normalize('NFD')
            .replace(/[̀-ͯ]/g, '')
            .replace(/đ/g, 'd')
            .replace(/Đ/g, 'd')
            .replace(/\s+/g, ' ')
            .trim();
    }

    function isTeacherName(str) {
        const norm = normalizeVietnameseName(str);
        return norm === "ptmn" ||
               norm === "co ptmn" ||
               norm === "miss ptmn" ||
               norm === "teacher ptmn" ||
               norm === "ptmn2026" ||
               norm === "pham thi minh nguyet" ||
               norm === "pham minh nguyet" ||
               norm === "minh nguyet" ||
               norm === "missnguyet2026" ||
               norm === "co nguyet" ||
               norm === "miss nguyet" ||
               norm === "nguyet pham" ||
               norm === "que anh" ||
               norm.includes("ptmn");
    }

    function getStudentRole(inputName) {
        const str = inputName || localStorage.getItem("studentName") || "";
        const norm = normalizeVietnameseName(str);
        if (!norm) return null;

        if (isTeacherName(norm)) {
            let teacherDisplay = str.trim();
            if (norm === "ptmn" || norm.includes("ptmn") || norm.includes("minh nguyet")) {
                teacherDisplay = "Cô Minh Nguyệt (PTMN)";
            } else if (norm === "missnguyet2026" || norm === "co nguyet" || norm === "miss nguyet" || norm === "nguyet pham") {
                teacherDisplay = "Cô Nguyệt (Giáo viên)";
            } else if (norm === "que anh") {
                teacherDisplay = "Quế Anh (Giáo viên)";
            }
            return { type: "teacher", displayName: teacherDisplay };
        }

        // Phạm Thị Thu Trang
        if (norm === "pham thi thu trang" || norm === "pham thu trang" || norm === "thu trang" || (norm.includes("thu trang") && norm.includes("pham"))) {
            return { type: "thu_trang", displayName: "Phạm Thị Thu Trang" };
        }

        // Lương Thị Yến Nhi
        if (norm === "luong thi yen nhi" || norm === "luong yen nhi" || norm === "yen nhi" || (norm.includes("yen nhi") && norm.includes("luong"))) {
            return { type: "yen_nhi", displayName: "Lương Thị Yến Nhi" };
        }

        // Nguyễn Hoàng Caty
        if (norm === "nguyen hoang caty" || norm === "hoang caty" || norm === "caty" || norm === "nguyen hoang ca ty" || norm.includes("caty")) {
            return { type: "caty", displayName: "Nguyễn Hoàng Caty" };
        }

        // Phạm Thị Hồng Phấn (TOEIC GROUP 3)
        if (norm === "pham thi hong phan" || norm === "hong phan" || (norm.includes("hong phan") && norm.includes("pham"))) {
            return { type: "hong_phan", displayName: "Phạm Thị Hồng Phấn" };
        }

        return null;
    }

    function _getStudentToeicGroup(role) {
        if (!role) return '';
        if (role.type === 'caty' || role.type === 'yen_nhi') return 'TOEIC-G1';
        if (role.type === 'thu_trang') return 'TOEIC-G2';
        if (role.type === 'hong_phan') return 'TOEIC-G3';
        return '';
    }

    function _getCachedToeicListeningParts(groupCode) {
        try {
            const raw = JSON.parse(localStorage.getItem('vstep_remote_unlock_toeiclistening_v1') || 'null');
            if (raw && raw.groupCode === groupCode && raw.cfg && Array.isArray(raw.cfg.parts)) return raw.cfg.parts.map(Number);
        } catch (_) {}
        return null;
    }

    async function refreshRemoteToeicListeningUnlock() {
        if (window._tlUnlockInFlight) return;
        const role = getStudentRole();
        const grp = _getStudentToeicGroup(role);
        if (!grp) return;
        let sso = null;
        try { sso = JSON.parse(localStorage.getItem('vstep_elearning_sso_v1') || 'null'); } catch (_) {}
        if (!sso || sso.isTeacher || sso.isDemo || !sso.classCode || !sso.classPassword || !sso.studentName || !sso.email) return;
        const apiUrl = 'https://script.google.com/macros/s/AKfycbyV8efK2p2EuHl24OVW3njDJfAl12OOsArvvxgXVX0du1aM1_EbmtkUrkac9d9uZLmL/exec';
        window._tlUnlockInFlight = true;
        try {
            const resp = await fetch(`${apiUrl}?action=student_profile&classCode=${encodeURIComponent(sso.classCode)}&classPassword=${encodeURIComponent(sso.classPassword)}&studentName=${encodeURIComponent(sso.studentName)}&email=${encodeURIComponent(sso.email)}&_t=${Date.now()}`, { cache: 'no-store' });
            const res = await resp.json();
            if (res && res.ok && Array.isArray(res.assignments)) {
                const rec = res.assignments.find(a => {
                    if (!a || a.siteId !== '__UNLOCK_CFG__' || a.siteName !== 'toeiclistening') return false;
                    try { const c = JSON.parse(a.instructions || '{}'); return c && c.g === grp; } catch (_) { return false; }
                });
                if (rec && rec.instructions) {
                    const cfg = JSON.parse(rec.instructions);
                    if (cfg && Array.isArray(cfg.parts)) {
                        const prev = JSON.stringify(_getCachedToeicListeningParts(grp));
                        localStorage.setItem('vstep_remote_unlock_toeiclistening_v1', JSON.stringify({ groupCode: grp, cfg, updatedAt: Date.now() }));
                        if (prev !== JSON.stringify(cfg.parts.map(Number))) refreshAccessUI();
                    }
                }
            }
        } catch (_) {} finally { window._tlUnlockInFlight = false; }
    }
    setTimeout(refreshRemoteToeicListeningUnlock, 800);
    document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') refreshRemoteToeicListeningUnlock(); });

    function isThuTrangStudent() {
        const role = getStudentRole();
        return role && role.type === "thu_trang";
    }

    function isContentLocked(partNum, sectionId) {
        if (window.isUnlocked) return false;

        const role = getStudentRole();

        // Giảng viên / Quản trị viên: Toàn quyền mở khóa
        if (role && role.type === "teacher") return false;

        // Ưu tiên cấu hình "Mở bài lớp này" từ E-learning Profile theo đúng nhóm TOEIC (GROUP 1 / 2 / 3)
        const grp = _getStudentToeicGroup(role);
        if (grp) {
            const remoteParts = _getCachedToeicListeningParts(grp);
            if (Array.isArray(remoteParts)) return !remoteParts.includes(Number(partNum));
        }

        // 1. Học viên Phạm Thị Thu Trang: Mở toàn bộ PART 01 & PART 02 (gồm toàn bộ bài học, Chép chính tả và TEST 01 - TEST 10)
        if (role && role.type === "thu_trang") {
            if (partNum === 1 || partNum === 2) {
                return false; // Mở toàn bộ Part 01 và Part 02 (bao gồm tất cả các TEST)
            }
            return true; // Khóa Part 03, Part 04
        }

        // 2. Học viên Lương Thị Yến Nhi & Nguyễn Hoàng Caty: "Yến Nhi và Caty mở được tới PART 03"
        if (role && (role.type === "yen_nhi" || role.type === "caty")) {
            if (partNum === 1 || partNum === 2 || partNum === 3) {
                return false; // Mở được tới hết Part 03
            }
            return true; // Khóa Part 04
        }

        // Chưa đăng nhập hoặc không thuộc danh sách học viên cấp quyền
        return true;
    }

    window.getStudentRole = getStudentRole;
    window.isThuTrangStudent = isThuTrangStudent;
    window.isContentLocked = isContentLocked;

    function refreshAccessUI() {
        if (typeof initializePart01Sidebar === 'function') initializePart01Sidebar();
        if (typeof initializePart02Sidebar === 'function') initializePart02Sidebar();
        if (typeof initializePart03Sidebar === 'function') initializePart03Sidebar();
        if (typeof initializePart04Sidebar === 'function') initializePart04Sidebar();

        const cardPart1 = document.getElementById("card-part1");
        const cardPart2 = document.getElementById("card-part2");
        const cardPart3 = document.getElementById("card-part3");
        const cardPart4 = document.getElementById("card-part4");

        const p2Locked = isContentLocked(2);
        const p3Locked = isContentLocked(3);
        const p4Locked = isContentLocked(4);

        // Update Dashboard Hero Greeting
        const greetingEl = document.getElementById("dashboardGreeting");
        if (greetingEl) {
            const role = getStudentRole();
            const currentName = role ? (role.displayName || role.name) : localStorage.getItem("studentName");
            if (currentName) {
                greetingEl.innerHTML = `XIN CHÀO, <span style="color: var(--accent-ink);">${currentName.toUpperCase()}</span>! 👋`;
            } else {
                greetingEl.textContent = "XIN CHÀO HỌC VIÊN! 👋";
            }
        }

        if (cardPart1) {
            cardPart1.classList.remove("locked");
            const tag = cardPart1.querySelector(".status-tag");
            if (tag) {
                tag.className = "status-tag active";
                tag.textContent = "ĐÃ SẴN SÀNG";
            }
            const cta = cardPart1.querySelector(".card-cta-btn");
            if (cta) cta.innerHTML = 'Vào học ngay <span class="cta-arrow">→</span>';
        }

        if (cardPart2) {
            const tag = cardPart2.querySelector(".status-tag");
            const cta = cardPart2.querySelector(".card-cta-btn");
            if (p2Locked) {
                cardPart2.classList.add("locked");
                if (tag) {
                    tag.className = "status-tag coming-soon";
                    tag.textContent = "ĐÃ KHÓA 🔒";
                }
                if (cta) cta.innerHTML = 'Mở khóa 🔒';
            } else {
                cardPart2.classList.remove("locked");
                if (tag) {
                    tag.className = "status-tag active";
                    tag.textContent = "ĐÃ SẴN SÀNG";
                }
                if (cta) cta.innerHTML = 'Vào học ngay <span class="cta-arrow">→</span>';
            }
        }

        if (cardPart3) {
            const tag = cardPart3.querySelector(".status-tag");
            const cta = cardPart3.querySelector(".card-cta-btn");
            if (p3Locked) {
                cardPart3.classList.add("locked");
                if (tag) {
                    tag.className = "status-tag coming-soon";
                    tag.textContent = "ĐÃ KHÓA 🔒";
                }
                if (cta) cta.innerHTML = 'Mở khóa 🔒';
            } else {
                cardPart3.classList.remove("locked");
                if (tag) {
                    tag.className = "status-tag active";
                    tag.textContent = "ĐÃ SẴN SÀNG";
                }
                if (cta) cta.innerHTML = 'Vào học ngay <span class="cta-arrow">→</span>';
            }
        }

        if (cardPart4) {
            const tag = cardPart4.querySelector(".status-tag");
            const cta = cardPart4.querySelector(".card-cta-btn");
            if (p4Locked) {
                cardPart4.classList.add("locked");
                if (tag) {
                    tag.className = "status-tag coming-soon";
                    tag.textContent = "ĐÃ KHÓA 🔒";
                }
                if (cta) cta.innerHTML = 'Mở khóa 🔒';
            } else {
                cardPart4.classList.remove("locked");
                if (tag) {
                    tag.className = "status-tag active";
                    tag.textContent = "ĐÃ SẴN SÀNG";
                }
                if (cta) cta.innerHTML = 'Vào học ngay <span class="cta-arrow">→</span>';
            }
        }

        // Sidebar Navigation titles
        const p2NavText = document.querySelector("#navPart2Btn .nav-item-text");
        if (p2NavText) {
            p2NavText.textContent = p2Locked ? "PART 02 🔒" : "PART 02";
        }
        const p3NavText = document.querySelector("#navPart3Btn .nav-item-text");
        if (p3NavText) {
            p3NavText.textContent = p3Locked ? "PART 03 🔒" : "PART 03";
        }
        const p4NavText = document.querySelector("#navPart4Btn .nav-item-text");
        if (p4NavText) {
            p4NavText.textContent = p4Locked ? "PART 04 🔒" : "PART 04";
        }
    }
    window.refreshAccessUI = refreshAccessUI;

    // App State
    const state = {
        activeView: "home",
        part03Data: null,
        part04Data: null,
        part03ActiveSection: "overview",
        part04ActiveSection: "overview", // Active category ID (e.g. 'overview', 'dang_01_topic')
        part03ActiveTab: "theory",
        part04ActiveTab: "theory", // 'theory', 'vocabulary', 'examples', 'practice'
        
        // Part 1 state
        part01ActiveSection: "overview",
        part01CurrentSlide: 1,
        part01TotalSlides: 1,
        part01SlidesData: [],
        
        // Part 2 state
        part02CurrentSlide: 1,
        part02TotalSlides: 318,
        
        // Audio state
        currentAudio: null,
        currentAudioBtn: null,
        
        // Progress tracking state
        answeredQuestions: {}, // Map of unique question key (slide_index) -> true
        
        // Quiz states
        quiz: {
            sectionId: null,
            questions: [],
            currentIdx: 0,
            score: 0,
            reviewMode: false,
            answers: {} // slide_index -> chosen option letter
        },
        setQuiz: {
            sectionId: null,
            sets: [],
            currentIdx: 0,
            completedSets: {}, // set_index -> score
            reviewMode: false,
            answers: {} // question_slide_index -> chosen option letter
        }
    };

    // --- LOCK & PASSWORD LOGIC ---
    window.isUnlocked = sessionStorage.getItem("portal_unlocked_v2") === "true";
    window.pendingUnlockCallback = null;

    window.showPaywallModal = function(callback, customMsg) {
        if (window.isUnlocked) {
            if (callback) callback();
            return;
        }
        window.pendingUnlockCallback = callback;
        const modal = document.getElementById('password-modal');
        if(modal) {
            modal.classList.remove('hidden');
            modal.style.opacity = '1';
            modal.style.pointerEvents = 'auto';
            document.getElementById('passwordInput').value = '';
            document.getElementById('passwordError').style.display = 'none';

            const desc = modal.querySelector('p');
            if (desc) {
                desc.textContent = customMsg || (isThuTrangStudent()
                    ? "Nội dung này hiện đang tạm khoá cho tài khoản của bạn. Vui lòng hoàn thành các bài học hiện tại hoặc liên hệ giáo viên để được mở thêm!"
                    : "Vui lòng nhập mật khẩu để truy cập.");
            }

            setTimeout(() => {
                const input = document.getElementById('passwordInput');
                if(input) input.focus();
            }, 50);
        }
    };

    window.closePasswordModal = function() {
        const modal = document.getElementById('password-modal');
        if(modal) {
            modal.style.opacity = '0';
            modal.style.pointerEvents = 'none';
            setTimeout(() => modal.classList.add('hidden'), 300);
        }
    };

    // Initialize modal event listeners directly (already in DOMContentLoaded)
    const submitBtn = document.getElementById('submitPasswordBtn');
    const cancelBtn = document.getElementById('cancelPasswordBtn');
    const passInput = document.getElementById('passwordInput');
    
    if (submitBtn) {
        submitBtn.addEventListener('click', () => {
            const rawVal = passInput ? passInput.value.trim() : "";
            const normVal = normalizeVietnameseName(rawVal);
            if (rawVal === "missnguyet2026" || normVal === "ptmn" || normVal === "que anh" || normVal === "pham thi minh nguyet" || normVal.includes("ptmn")) {
                window.isUnlocked = true;
                sessionStorage.setItem("portal_unlocked_v2", "true");
                window.closePasswordModal();
                if (window.pendingUnlockCallback) window.pendingUnlockCallback();

                // Refresh sidebars and dashboard cards
                if (typeof refreshAccessUI === 'function') refreshAccessUI();
            } else {
                const err = document.getElementById('passwordError');
                if(err) err.style.display = 'block';
            }
        });
    }
    
    if (cancelBtn) {
        cancelBtn.addEventListener('click', window.closePasswordModal);
    }
    
    if (passInput) {
        passInput.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') submitBtn.click();
        });
    }
    // --- END LOCK LOGIC ---


    // Inline SVG Icon Constants (Safe offline fallbacks to replace FontAwesome)
    const icons = {
        play: `<svg viewBox="0 0 24 24" width="22" height="22" fill="currentColor" style="display:inline-block; vertical-align:middle;"><path d="M8 5v14l11-7z"/></svg>`,
        pause: `<svg viewBox="0 0 24 24" width="22" height="22" fill="currentColor" style="display:inline-block; vertical-align:middle;"><path d="M6 19h4V5H6v14zm8-14v14h4V5h-4z"/></svg>`,
        chevronDown: `<svg viewBox="0 0 24 24" width="14" height="14" fill="currentColor" style="display:inline-block; vertical-align:middle;"><path d="M7 10l5 5 5-5z"/></svg>`,
        chevronUp: `<svg viewBox="0 0 24 24" width="14" height="14" fill="currentColor" style="display:inline-block; vertical-align:middle;"><path d="M7 14l5-5 5 5z"/></svg>`
    };

    // Category tree mapping matching the requested structure
    const categoryTree = [
        {
            type: "item",
            id: "overview",
            title: "Tổng quan Phần 03"
        },
        {
            type: "item",
            id: "tips",
            title: "Chiến thuật làm bài"
        },
        {
            type: "group",
            title: "1. Câu hỏi bối cảnh",
            items: [
                { id: "dang_01_topic", title: "1.1. Chủ đề" },
                { id: "dang_01_location", title: "1.2. Địa điểm" },
                { id: "dang_01_identity", title: "1.3. Nghề nghiệp" }
            ]
        },
        {
            type: "group",
            title: "2. Câu hỏi thông tin chi tiết",
            items: [
                { id: "dang_02_problem", title: "2.1. Vấn đề" },
                { id: "dang_02_why", title: "2.2. Lý do / Mục đích" },
                { id: "dang_02_what_say", title: "2.3. Thông tin đề cập" },
                { id: "dang_02_what_according", title: "2.4. According to..." }
            ]
        },
        {
            type: "group",
            title: "3. Chức năng giao tiếp",
            items: [
                { id: "dang_02_what_request", title: "3.1. Yêu cầu" },
                { id: "dang_02_what_suggest", title: "3.2. Gợi ý / Đề xuất" }
            ]
        },
        {
            type: "group",
            title: "4. Câu hỏi suy luận",
            items: [
                { id: "dang_02_what_do_next", title: "4.1. Hành động tiếp theo" },
                { id: "dang_02_what_imply", title: "4.2. Ngụ ý" }
            ]
        },
        {
            type: "group",
            title: "5. Kết hợp hình ảnh",
            items: [
                { id: "dang_visual_questions", title: "5.1. Câu hỏi hình ảnh" }
            ]
        }
    ];

    // Category tree mapping for Part 4
    
    const categoryTreeP1 = [
        { type: "item", id: "overview", title: "Tổng quan Phần 01" },
        { type: "item", id: "dang_01", title: "Dạng 1: Tranh 1 người" },
        { type: "item", id: "dang_02", title: "Dạng 2: Tranh nhiều người" },
        { type: "item", id: "dang_03", title: "Dạng 3: Tranh mô tả vật" }
    ];

    const categoryTreeP2 = [
        { type: "item", id: "overview", title: "TỔNG QUAN PHẦN 02" },
        { 
            type: "group", 
            title: "1. INFORMATION QUESTIONS",
            items: [
                { id: "info_who", title: "Questions with Who/Whom/Whose" },
                { id: "info_where", title: "Questions with Where" },
                { id: "info_when", title: "Questions with When" },
                { id: "info_why", title: "Questions with Why" },
                { id: "info_what", title: "Questions with What" },
                { id: "info_how", title: "Questions with How" }
            ]
        },
        { 
            type: "group", 
            title: "2. YES/NO QUESTIONS",
            items: [
                { id: "yn_basic", title: "Basic Yes/No" },
                { id: "yn_negative", title: "Negative Questions" },
                { id: "yn_tag", title: "Tag Questions" },
                { id: "yn_embedded", title: "Embedded Questions" }
            ]
        },
        { type: "item", id: "choice_questions", title: "3. CHOICE QUESTIONS" },
        { type: "item", id: "suggestions_invitations", title: "4. SUGGESTIONS & INVITATIONS" },
        { type: "item", id: "statements", title: "5. STATEMENTS" }
    ];

    const practiceTestsP2 = [
        { id: "test_01", title: "TEST 01" },
        { id: "test_02", title: "TEST 02" },
        { id: "test_03", title: "TEST 03" },
        { id: "test_04", title: "TEST 04" },
        { id: "test_05", title: "TEST 05" },
        { id: "test_06", title: "TEST 06" },
        { id: "test_07", title: "TEST 07" },
        { id: "test_08", title: "TEST 08" },
        { id: "test_09", title: "TEST 09" },
        { id: "test_10", title: "TEST 10" }
    ];

    const categoryTreeP4 = [
        {
            type: "item",
            id: "overview",
            title: "Tổng quan Phần 04"
        },
        {
            type: "group",
            title: "CÁC CHỦ ĐỀ THƯỜNG GẶP",
            items: [
                { id: "topic_01", title: "1. Tin nhắn điện thoại" },
                { id: "topic_02", title: "2. Thông báo" },
                { id: "topic_03", title: "3. Quảng cáo & Tuyển dụng" },
                { id: "topic_04", title: "4. Phát thanh, Podcast & Video" },
                { id: "topic_05", title: "5. Diễn thuyết & Đào tạo" },
                { id: "topic_06", title: "6. Trích đoạn cuộc họp" },
                { id: "topic_07", title: "7. Tham quan có hướng dẫn" }
            ]
        },
        {
            type: "group",
            title: "CHIẾN THUẬT CÂU HỎI ĐẶC TRƯNG",
            items: [
                { id: "strat_imply", title: "1. Câu hỏi Ngụ ý (~3 câu/đề)" },
                { id: "strat_graphic", title: "2. Câu hỏi Hình ảnh (~2 câu/đề)" }
            ]
        }
    ];

    // Load progress from localStorage
    try {
        const savedProgress = localStorage.getItem("toeic_answered_questions");
        if (savedProgress) {
            state.answeredQuestions = JSON.parse(savedProgress);
        }
    } catch (e) {
        console.error("Failed to load progress:", e);
    }

    // DOM Elements
    const sidebar = document.getElementById("sidebar");
    const toggleSidebarBtn = document.getElementById("toggleSidebarBtn");
    const toggleIcon = document.getElementById("toggleIcon");
    
    const navHomeBtn = document.getElementById("navHomeBtn");
    const navPart2Btn = document.getElementById("navPart2Btn");
    const navPart3Btn = document.getElementById("navPart3Btn");
    const part3SubmenuContainer = document.getElementById("part3SubmenuContainer");
    const part3ExpandIcon = document.getElementById("part3ExpandIcon");
    
    const themeToggleBtn = document.getElementById("themeToggleBtn");
    const themeIcon = document.getElementById("themeIcon");
    const themeText = document.getElementById("themeText");
    
    const conceptsNavList = document.getElementById("concepts-nav-list");
    const topicsNavList = document.getElementById("topics-nav-list");
    
    
    // Part 1 elements

    const part1SubmenuContainer = document.getElementById("part1SubmenuContainer");
    const part1ExpandIcon = document.getElementById("part1ExpandIcon");
    const part1ConceptsNavList = document.getElementById("part1-concepts-nav-list");
    const part1TopicsNavList = document.getElementById("part1-topics-nav-list");
    
    const viewPart1 = document.getElementById("view-part1");
    const part1Panel = document.getElementById("part1-panel");

    // Part 4 elements
    const navPart4Btn = document.getElementById("navPart4Btn");
    const part4SubmenuContainer = document.getElementById("part4SubmenuContainer");
    const part4ExpandIcon = document.getElementById("part4ExpandIcon");
    const part4ConceptsNavList = document.getElementById("part4-concepts-nav-list");
    const part4TopicsNavList = document.getElementById("part4-topics-nav-list");

    const contentViews = document.querySelectorAll(".content-view");
    const mainTitleText = document.getElementById("main-title-text");

    // Part 2 elements
    const viewPart2 = document.getElementById("view-part2");
    const part2SubmenuContainer = document.getElementById("part2SubmenuContainer");
    const part2ExpandIcon = document.getElementById("part2ExpandIcon");
    const part2ConceptsNavList = document.getElementById("part2-concepts-nav-list");
    const part2PracticeNavList = document.getElementById("part2-practice-nav-list");
    const secTestP2 = document.getElementById("sec-test-p2");
    const testContentAreaP2 = document.getElementById("test-content-area-p2");

    const panelTitleP2 = document.getElementById("panel-title-p2");
    const breadParentP2 = document.getElementById("bread-parent-p2");
    const breadCurrentP2 = document.getElementById("bread-current-p2");
    const secBtnTheoryP2 = document.getElementById("sec-btn-theory-p2");
    const secBtnVocabularyP2 = document.getElementById("sec-btn-vocabulary-p2");
    const secBtnExamplesP2 = document.getElementById("sec-btn-examples-p2");
    const secBtnPracticeP2 = document.getElementById("sec-btn-practice-p2");
    const secBtnDictationP2 = document.getElementById("sec-btn-dictation-p2");
    
    const secTheoryP2 = document.getElementById("sec-theory-p2");
    const secVocabularyP2 = document.getElementById("sec-vocabulary-p2");
    const secExamplesP2 = document.getElementById("sec-examples-p2");
    const secPracticeP2 = document.getElementById("sec-practice-p2");
    const secDictationP2 = document.getElementById("sec-dictation-p2");
    
    const theoryContentAreaP2 = document.getElementById("theory-content-area-p2");
    const vocabularyContentAreaP2 = document.getElementById("vocabulary-content-area-p2");
    const examplesContentAreaP2 = document.getElementById("examples-content-area-p2");
    const practiceContentAreaP2 = document.getElementById("practice-content-area-p2");
    const dictationContentAreaP2 = document.getElementById("dictation-content-area-p2");

    // Part 3 elements
    const breadParent = document.getElementById("bread-parent");
    const breadCurrent = document.getElementById("bread-current");
    const panelTitle = document.getElementById("panel-title");
    const panelTabBtns = document.querySelectorAll(".panel-section-btn");
    const panelTabs = document.querySelectorAll(".panel-content");
    
    const theoryContentArea = document.getElementById("theory-content-area");
    const vocabularyContentArea = document.getElementById("vocabulary-content-area");
    const examplesContentArea = document.getElementById("examples-content-area");
    const practiceContentArea = document.getElementById("practice-content-area");
    const dictationContentAreaP3 = document.getElementById("dictation-content-area-p3");


    // Part 4 elements (Main View)
    const breadParentP4 = document.getElementById("bread-parent-p4");
    const breadCurrentP4 = document.getElementById("bread-current-p4");
    const panelTitleP4 = document.getElementById("panel-title-p4");
    
    const secBtnTheoryP4 = document.getElementById("sec-btn-theory-p4");
    const secBtnVocabularyP4 = document.getElementById("sec-btn-vocabulary-p4");
    const secBtnExamplesP4 = document.getElementById("sec-btn-examples-p4");
    const secBtnPracticeP4 = document.getElementById("sec-btn-practice-p4");
    const secBtnDictationP4 = document.getElementById("sec-btn-dictation-p4");
    
    const secTheoryP4 = document.getElementById("sec-theory-p4");
    const secVocabularyP4 = document.getElementById("sec-vocabulary-p4");
    const secExamplesP4 = document.getElementById("sec-examples-p4");
    const secPracticeP4 = document.getElementById("sec-practice-p4");
    const secDictationP4 = document.getElementById("sec-dictation-p4");
    
    const theoryContentAreaP4 = document.getElementById("theory-content-area-p4");
    const vocabularyContentAreaP4 = document.getElementById("vocabulary-content-area-p4");
    const examplesContentAreaP4 = document.getElementById("examples-content-area-p4");
    const practiceContentAreaP4 = document.getElementById("practice-content-area-p4");
    const dictationContentAreaP4 = document.getElementById("dictation-content-area-p4");
    
    const panelTabBtnsP4 = document.querySelectorAll(".panel-section-btn-p4");
    const panelTabsP4 = document.querySelectorAll(".panel-content-p4");

    // Result Modal elements
    const resultModal = document.getElementById("result-modal");
    const modalScore = document.getElementById("modal-score");
    const modalTotal = document.getElementById("modal-total");
    const modalMessage = document.getElementById("modal-message");
    const modalReviewBtn = document.getElementById("modal-review-btn");
    const modalRetryBtn = document.getElementById("modal-retry-btn");

    const TOTAL_QUESTIONS_COUNT = 271;

    // Confetti Canvas Particle System
    const canvas = document.getElementById("confettiCanvas");
    const ctx = canvas.getContext("2d");
    let particles = [];
    let animationFrameId = null;

    function resizeCanvas() {
        canvas.width = window.innerWidth;
        canvas.height = window.innerHeight;
    }
    window.addEventListener("resize", resizeCanvas);
    resizeCanvas();

    class ConfettiParticle {
        constructor(x, y, isGoldOnly = false) {
            this.x = x;
            this.y = y;
            this.size = Math.random() * 8 + 4;
            this.speedX = Math.random() * 10 - 5;
            this.speedY = Math.random() * -12 - 4;
            this.rotation = Math.random() * 360;
            this.rotationSpeed = Math.random() * 4 - 2;
            this.gravity = 0.25;
            
            if (isGoldOnly) {
                const goldTones = ['#ffd700', '#f59e0b', '#fbbf24', '#fef08a'];
                this.color = goldTones[Math.floor(Math.random() * goldTones.length)];
            } else {
                const colors = ['#00f2fe', '#a855f7', '#ec4899', '#3b82f6', '#10b981'];
                this.color = colors[Math.floor(Math.random() * colors.length)];
            }
        }
        
        update() {
            this.x += this.speedX;
            this.y += this.speedY;
            this.speedY += this.gravity;
            this.rotation += this.rotationSpeed;
        }
        
        draw() {
            ctx.save();
            ctx.translate(this.x, this.y);
            ctx.rotate(this.rotation * Math.PI / 180);
            ctx.fillStyle = this.color;
            ctx.fillRect(-this.size / 2, -this.size / 2, this.size, this.size);
            ctx.restore();
        }
    }

    function spawnConfetti(count = 50, isGoldOnly = false) {
        for (let i = 0; i < count; i++) {
            particles.push(new ConfettiParticle(
                canvas.width * (0.25 + Math.random() * 0.5),
                canvas.height * 0.85,
                isGoldOnly
            ));
        }
        
        if (!animationFrameId) {
            animateConfetti();
        }
    }

    function animateConfetti() {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        
        for (let i = particles.length - 1; i >= 0; i--) {
            const p = particles[i];
            p.update();
            p.draw();
            
            // Remove offscreen
            if (p.y > canvas.height || p.x < 0 || p.x > canvas.width) {
                particles.splice(i, 1);
            }
        }
        
        if (particles.length > 0) {
            animationFrameId = requestAnimationFrame(animateConfetti);
        } else {
            cancelAnimationFrame(animationFrameId);
            animationFrameId = null;
        }
    }

    /* -------------------------------------------------------------
       1. PROGRESS TRACKING & SCORE REPORTING
       ------------------------------------------------------------- */
    function updateRouteProgress() {
        const answeredCount = Object.keys(state.answeredQuestions).length;
        const percentage = Math.min(100, Math.floor((answeredCount / TOTAL_QUESTIONS_COUNT) * 100));
        
        const percentageText = document.getElementById("progress-percentage");
        const barFill = document.getElementById("progress-bar-fill");
        
        if (percentageText) percentageText.textContent = `${percentage}%`;
        if (barFill) barFill.style.width = `${percentage}%`;
    }

    function markQuestionAnswered(questionKey) {
        state.answeredQuestions[questionKey] = true;
        updateRouteProgress();
        try {
            localStorage.setItem("toeic_answered_questions", JSON.stringify(state.answeredQuestions));
        } catch (e) {
            console.error("Failed to load progress:", e);
        }
    }

    function submitToGoogleForm(studentName, sectionTitle, typeLabel, score, total) {
        if ((localStorage.getItem("studentClass") || "").toUpperCase() === "GV") return;
        const formUrl = "https://docs.google.com/forms/d/e/1FAIpQLSfDHLX7j91RApmGiu7OT83fJ7r5outpA6-pDtrdDO_Us7x7WA/formResponse";
        const entryId = "entry.388968236";
        const reportValue = `[LISTENING] ${studentName} - ${sectionTitle} - ${typeLabel} - ${score}/${total}`;
        
        const iframe = document.createElement('iframe');
        iframe.name = 'hidden_iframe';
        iframe.style.display = 'none';
        document.body.appendChild(iframe);
        
        const form = document.createElement('form');
        form.action = formUrl;
        form.method = 'POST';
        form.target = 'hidden_iframe';
        
        const input = document.createElement('input');
        input.type = 'hidden';
        input.name = entryId;
        input.value = reportValue;
        
        form.appendChild(input);
        document.body.appendChild(form);
        form.submit();
        
        setTimeout(() => {
            if (form.parentNode) document.body.removeChild(form);
            if (iframe.parentNode) document.body.removeChild(iframe);
        }, 1000);
    }

    /* -------------------------------------------------------------
       2. VIEW SWITCHING & SUBMENU COLLAPSIBLE
       ------------------------------------------------------------- */
    
    function togglePart1Submenu(expand) {
        if (!part1SubmenuContainer) return;
        const card = part1SubmenuContainer.closest(".sidebar-part-card");
        if (expand) {
            part1SubmenuContainer.style.display = "block";
            if (card) card.classList.add("is-open");
            if (part1ExpandIcon) part1ExpandIcon.innerHTML = `<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="m6 9 6 6 6-6"/></svg>`;
        } else {
            part1SubmenuContainer.style.display = "none";
            if (card) card.classList.remove("is-open");
            if (part1ExpandIcon) part1ExpandIcon.innerHTML = `<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="m9 18 6-6-6-6"/></svg>`;
        }
    }
    function togglePart2Submenu(expand) {
        if (!part2SubmenuContainer) return;
        const card = part2SubmenuContainer.closest(".sidebar-part-card");
        if (expand) {
            part2SubmenuContainer.style.display = "block";
            if (card) card.classList.add("is-open");
            if (part2ExpandIcon) part2ExpandIcon.innerHTML = `<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="m6 9 6 6 6-6"/></svg>`;
        } else {
            part2SubmenuContainer.style.display = "none";
            if (card) card.classList.remove("is-open");
            if (part2ExpandIcon) part2ExpandIcon.innerHTML = `<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="m9 18 6-6-6-6"/></svg>`;
        }
    }

    function togglePart3Submenu(expand) {
        const card = part3SubmenuContainer ? part3SubmenuContainer.closest(".sidebar-part-card") : null;
        if (expand) {
            part3SubmenuContainer.style.display = "block";
            if (card) card.classList.add("is-open");
            part3ExpandIcon.innerHTML = `<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="m6 9 6 6 6-6"/></svg>`;
        } else {
            part3SubmenuContainer.style.display = "none";
            if (card) card.classList.remove("is-open");
            part3ExpandIcon.innerHTML = `<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="m9 18 6-6-6-6"/></svg>`;
        }
    }

    function togglePart4Submenu(expand) {
        const card = part4SubmenuContainer ? part4SubmenuContainer.closest(".sidebar-part-card") : null;
        if (expand) {
            part4SubmenuContainer.style.display = "block";
            if (card) card.classList.add("is-open");
            part4ExpandIcon.innerHTML = `<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="m6 9 6 6 6-6"/></svg>`;
        } else {
            part4SubmenuContainer.style.display = "none";
            if (card) card.classList.remove("is-open");
            part4ExpandIcon.innerHTML = `<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="m9 18 6-6-6-6"/></svg>`;
        }
    }

    // Wire 3-row sidebar accordions & TỔNG QUAN links (Parts 01–04)
    document.querySelectorAll(".sidebar-accordion-btn").forEach(btn => {
        btn.addEventListener("click", (e) => {
            e.stopPropagation();
            const target = document.getElementById(btn.getAttribute("data-target"));
            if (!target) return;
            const isOpen = target.style.display === "flex";
            target.style.display = isOpen ? "none" : "flex";
            btn.classList.toggle("open", !isOpen);
        });
    });
    document.querySelectorAll(".sidebar-sub-link[data-overview-part]").forEach(btn => {
        btn.addEventListener("click", (e) => {
            e.stopPropagation();
            const p = btn.getAttribute("data-overview-part");
            if (isContentLocked(Number(p))) { switchView("part" + p); return; }
            document.querySelectorAll(".sidebar-sub-link, .submenu-item").forEach(el => el.classList.remove("active"));
            btn.classList.add("active");
            if (p === "1") { switchView("part1"); loadSectionP1("overview"); }
            else if (p === "2") { switchView("part2"); loadSectionP2("overview"); }
            else if (p === "3") { switchView("part3"); loadSection("overview"); }
            else if (p === "4") { switchView("part4"); loadSectionP4("overview"); }
        });
    });

    function switchView(viewName) {
        if (viewName === "part2" && isContentLocked(2)) {
            window.showPaywallModal(() => switchView(viewName), "Phần 02 hiện đang tạm khoá cho tài khoản của bạn. Vui lòng hoàn thành các bài học hiện tại hoặc liên hệ giáo viên để được mở thêm!");
            return;
        }
        if (viewName === "part3" && isContentLocked(3)) {
            window.showPaywallModal(() => switchView(viewName), "Phần 03 hiện đang tạm khoá cho tài khoản của bạn. Vui lòng hoàn thành các bài học hiện tại hoặc liên hệ giáo viên để được mở thêm!");
            return;
        }
        if (viewName === "part4" && isContentLocked(4)) {
            window.showPaywallModal(() => switchView(viewName), "Phần 04 hiện đang tạm khoá cho tài khoản của bạn. Vui lòng hoàn thành các bài học hiện tại hoặc liên hệ giáo viên để được mở thêm!");
            return;
        }
        state.activeView = viewName;
        stopAudio();
        
        // Update sidebar highlights
        if (viewName === "home") {
            navHomeBtn.classList.add("active");
            navPart2Btn.classList.remove("active");
            navPart3Btn.classList.remove("active");
            navPart4Btn.classList.remove("active");
            document.querySelectorAll(".submenu-item").forEach(item => item.classList.remove("active"));
            if (typeof togglePart1Submenu !== "undefined") togglePart1Submenu(false);
            togglePart3Submenu(false);
            togglePart4Submenu(false);
            if (typeof refreshAccessUI === 'function') refreshAccessUI();
        } else if (viewName === "part2") {
            navHomeBtn.classList.remove("active");
            navPart2Btn.classList.add("active");
            navPart3Btn.classList.remove("active");
            if (navPart4Btn) navPart4Btn.classList.remove("active");
            document.querySelectorAll(".submenu-item").forEach(item => item.classList.remove("active"));
            
            if (typeof togglePart1Submenu !== "undefined") togglePart1Submenu(false);
            if (typeof togglePart2Submenu !== "undefined") togglePart2Submenu(true);
            togglePart3Submenu(false);
            togglePart4Submenu(false);
            
            if (state.part02ActiveSection) {
                loadSectionP2(state.part02ActiveSection);
            } else {
                if (typeof categoryTreeP2 !== "undefined" && categoryTreeP2.length > 0) {
                    loadSectionP2(categoryTreeP2[0].id);
                }
            }
        
        } else if (viewName === "part1") {
            navHomeBtn.classList.remove("active");
            navPart2Btn.classList.remove("active");
            navPart3Btn.classList.remove("active");
            if (navPart4Btn) navPart4Btn.classList.remove("active");
            if (navPart1Btn) navPart1Btn.classList.add("active");
            
            document.querySelectorAll(".submenu-item").forEach(item => {
                if (item.getAttribute("data-id") === state.part01ActiveSection) {
                    item.classList.add("active");
                } else {
                    item.classList.remove("active");
                }
            });
            if (typeof togglePart3Submenu !== 'undefined') togglePart3Submenu(false);
            if (typeof togglePart4Submenu !== 'undefined') togglePart4Submenu(false);
            togglePart1Submenu(true);
            
            if (!state.part01ActiveSection || state.part01ActiveSection === "overview") {
                loadSectionP1("overview");
            } else {
                loadSectionP1(state.part01ActiveSection);
            }
        } else if (viewName === "part3") {
            navHomeBtn.classList.remove("active");
            navPart2Btn.classList.remove("active");
            navPart3Btn.classList.add("active");
            document.querySelectorAll(".submenu-item").forEach(item => {
                if (item.getAttribute("data-id") === state.part03ActiveSection) {
                    item.classList.add("active");
                } else {
                    item.classList.remove("active");
                }
            });
            if (typeof togglePart1Submenu !== "undefined") togglePart1Submenu(false);
            togglePart3Submenu(true);
            togglePart4Submenu(false);
        } else if (viewName === "part4") {
            navHomeBtn.classList.remove("active");
            navPart2Btn.classList.remove("active");
            navPart3Btn.classList.remove("active");
            navPart4Btn.classList.add("active");
            document.querySelectorAll(".submenu-item").forEach(item => {
                if (item.getAttribute("data-id") === state.part04ActiveSection) {
                    item.classList.add("active");
                } else {
                    item.classList.remove("active");
                }
            });
            togglePart3Submenu(false);
            if (typeof togglePart1Submenu !== "undefined") togglePart1Submenu(false);
            togglePart4Submenu(true);
            if (!state.part04ActiveSection || state.part04ActiveSection === "overview") {
                loadSectionP4("overview");
            } else {
                loadSectionP4(state.part04ActiveSection);
            }
        }
        
        // Toggle views
        contentViews.forEach(view => {
            if (view.id === `view-${viewName}`) {
                view.classList.add("active");
            } else {
                view.classList.remove("active");
            }
        });
        
        // Sync Main Title Header
        if (viewName === "home") {
            mainTitleText.textContent = "TOEIC LISTENING ZONE";
        } else if (viewName === "part2") {
            mainTitleText.textContent = "PART 02: QUESTIONS-RESPONSES";
        
        } else if (viewName === "part1") {
            navHomeBtn.classList.remove("active");
            navPart2Btn.classList.remove("active");
            navPart3Btn.classList.remove("active");
            if (navPart4Btn) navPart4Btn.classList.remove("active");
            if (navPart1Btn) navPart1Btn.classList.add("active");
            
            document.querySelectorAll(".submenu-item").forEach(item => {
                if (item.getAttribute("data-id") === state.part01ActiveSection) {
                    item.classList.add("active");
                } else {
                    item.classList.remove("active");
                }
            });
            if (typeof togglePart3Submenu !== 'undefined') togglePart3Submenu(false);
            if (typeof togglePart4Submenu !== 'undefined') togglePart4Submenu(false);
            togglePart1Submenu(true);
            
            if (!state.part01ActiveSection || state.part01ActiveSection === "overview") {
                loadSectionP1("overview");
            } else {
                loadSectionP1(state.part01ActiveSection);
            }
        } else if (viewName === "part3") {
            mainTitleText.textContent = "PART 03: SHORT CONVERSATIONS";
        } else if (viewName === "part4") {
            mainTitleText.textContent = "PART 04: SHORT TALKS";
        }
    }
    
    navHomeBtn.addEventListener("click", () => switchView("home"));
    
    if (navPart1Btn) {
        navPart1Btn.addEventListener("click", () => {
            if (state.activeView === "part1") {
                const isVisible = part1SubmenuContainer.style.display === "block";
                togglePart1Submenu(!isVisible);
            } else {
                switchView("part1");
            }
        });
    }

    navPart2Btn.addEventListener("click", () => {
        if (isContentLocked(2)) {
            window.showPaywallModal(() => switchView("part2"), "Phần 02 hiện đang tạm khoá cho tài khoản của bạn. Vui lòng liên hệ giáo viên để được mở thêm!");
            return;
        }
        if (viewPart2.classList.contains("active")) {
            const isExpanded = part2SubmenuContainer.style.display === "block";
            togglePart2Submenu(!isExpanded);
        } else {
            switchView("part2");
        }
    });

    navPart3Btn.addEventListener("click", () => {
        if (isContentLocked(3)) {
            window.showPaywallModal(() => loadSection(state.part03ActiveSection || "overview"), "Phần 03 hiện đang tạm khoá cho tài khoản của bạn. Vui lòng liên hệ giáo viên để được mở thêm!");
            return;
        }
        if (state.activeView === "part3") {
            const isVisible = part3SubmenuContainer.style.display === "block";
            togglePart3Submenu(!isVisible);
        } else {
            loadSection(state.part03ActiveSection || "overview");
        }
    });

    if (typeof navPart4Btn !== 'undefined' && navPart4Btn) {
        navPart4Btn.addEventListener("click", () => {
            if (isContentLocked(4)) {
                window.showPaywallModal(() => {
                    if (state.activeView !== "part4") {
                        loadSectionP4(state.part04ActiveSection || "overview");
                    }
                }, "Phần 04 hiện đang tạm khoá cho tài khoản của bạn. Vui lòng liên hệ giáo viên để được mở thêm!");
                return;
            }
            if (state.activeView === "part4") {
                const isVisible = part4SubmenuContainer.style.display === "block";
                togglePart4Submenu(!isVisible);
            } else {
                loadSectionP4(state.part04ActiveSection || "overview");
            }
        });
    }

    // Quick triggers from Dashboard
    const cardPart1 = document.getElementById("card-part1");
    if (cardPart1) {
        cardPart1.addEventListener("click", () => switchView("part1"));
    }

    const cardPart2 = document.getElementById("card-part2");
    if (cardPart2) {
        cardPart2.addEventListener("click", () => {
            if (isContentLocked(2)) {
                window.showPaywallModal(() => switchView("part2"), "Phần 02 hiện đang tạm khoá cho tài khoản của bạn. Vui lòng liên hệ giáo viên để được mở thêm!");
                return;
            }
            switchView("part2");
        });
    }
    const cardPart3 = document.getElementById("card-part3");
    if (cardPart3) {
        cardPart3.addEventListener("click", () => {
            if (isContentLocked(3)) {
                window.showPaywallModal(() => loadSection("overview"), "Phần 03 hiện đang tạm khoá cho tài khoản của bạn. Vui lòng liên hệ giáo viên để được mở thêm!");
                return;
            }
            loadSection("overview");
        });
    }
    const cardPart4 = document.getElementById("card-part4");
    if (cardPart4) {
        cardPart4.addEventListener("click", () => {
            if (isContentLocked(4)) {
                window.showPaywallModal(() => loadSectionP4("overview"), "Phần 04 hiện đang tạm khoá cho tài khoản của bạn. Vui lòng liên hệ giáo viên để được mở thêm!");
                return;
            }
            loadSectionP4("overview");
        });
    }


    // Sidebar Toggling
    toggleSidebarBtn.addEventListener("click", () => {
        sidebar.classList.toggle("collapsed");
        if (sidebar.classList.contains("collapsed")) {
            toggleIcon.innerHTML = `<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m13 17 5-5-5-5M6 17l5-5-5-5"/></svg>`;
        } else {
            toggleIcon.innerHTML = `<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m11 17-5-5 5-5M18 17l-5-5 5-5"/></svg>`;
        }
    });

    /* -------------------------------------------------------------
       4. AUDIO PLAYER
       ------------------------------------------------------------- */
    function stopAudio() {
        if (state.currentAudio) {
            state.currentAudio.pause();
            state.currentAudio = null;
        }
        if (state.currentAudioBtn) {
            state.currentAudioBtn.innerHTML = icons.play;
            state.currentAudioBtn = null;
        }
    }
    window.stopGlobalAudio = stopAudio;

    function createAudioPlayer(audioFile, container) {
        if (!audioFile) {
            container.innerHTML = `
                <div class="audio-player-card">
                    <p style="color: var(--text-muted); font-size: 0.85rem; text-align: center; font-weight: 700; margin: 0;">
                        🔇 Không có file âm thanh nghe.
                    </p>
                </div>
            `;
            return;
        }
        
        let resolvedFile = audioFile;
        if (state.currentPart === 'part03' && typeof audioFile === 'string' && audioFile.startsWith('media') && !audioFile.includes('/')) {
            resolvedFile = `part03/${audioFile}`;
        }
        const audioUrl = resolvedFile.startsWith('media/') ? resolvedFile : `media/${resolvedFile}`;
        
        container.innerHTML = `
            <div class="audio-player-card" style="border-bottom: 1px solid var(--border); background: rgba(255,255,255,0.015);">
                <div class="audio-controls-row">
                    <button type="button" class="play-pause-btn">
                        ${icons.play}
                    </button>
                    
                    <div class="progress-bar-wrapper">
                        <span class="time-stamp time-current">00:00</span>
                        <input type="range" class="progress-slider" min="0" value="0" step="0.1">
                        <span class="time-stamp time-duration">00:00</span>
                    </div>
                    
                    <div class="speed-selector-wrapper">
                        <select class="speed-select">
                            <option value="0.75">0.75x</option>
                            <option value="1.0" selected>1.0x (Chuẩn)</option>
                            <option value="1.2">1.2x</option>
                            <option value="1.5">1.5x</option>
                        </select>
                    </div>
                </div>
            </div>
        `;
        
        const playBtn = container.querySelector(".play-pause-btn");
        const slider = container.querySelector(".progress-slider");
        const timeCurrent = container.querySelector(".time-current");
        const timeDuration = container.querySelector(".time-duration");
        const speedSelect = container.querySelector(".speed-select");
        
        const audio = new Audio(audioUrl);
        audio.preload = "metadata";
        if (window.clickableTranscript && typeof window.clickableTranscript.registerAudio === "function") {
            window.clickableTranscript.registerAudio(audioUrl, audio, {
                isMain: true,
                resetUi: () => {
                    playBtn.innerHTML = icons.play;
                    if (state.currentAudio === audio) {
                        state.currentAudio = null;
                        state.currentAudioBtn = null;
                    }
                }
            });
        }
        
        const formatTime = (secs) => {
            if (!isFinite(secs) || isNaN(secs) || secs < 0) return "00:00";
            const m = Math.floor(secs / 60).toString().padStart(2, "0");
            const s = Math.floor(secs % 60).toString().padStart(2, "0");
            return `${m}:${s}`;
        };
        
        audio.addEventListener("loadedmetadata", () => {
            if (isFinite(audio.duration) && audio.duration > 0) {
                slider.max = audio.duration;
                timeDuration.textContent = formatTime(audio.duration);
            }
        });
        
        audio.addEventListener("timeupdate", () => {
            if (!slider.dragging) {
                if (isFinite(audio.duration) && audio.duration > 0 && Number(slider.max) !== audio.duration) {
                    slider.max = audio.duration;
                    timeDuration.textContent = formatTime(audio.duration);
                }
                slider.value = audio.currentTime;
                timeCurrent.textContent = formatTime(audio.currentTime);
            }
        });
        
        audio.addEventListener("ended", () => {
            playBtn.innerHTML = icons.play;
            if (state.currentAudio === audio) {
                state.currentAudio = null;
                state.currentAudioBtn = null;
            }
        });
        
        playBtn.addEventListener("click", () => {
            if (audio.paused) {
                if (window.clickableTranscript) window.clickableTranscript.stopActive(true);
                stopAudio();
                
                audio.playbackRate = parseFloat(speedSelect.value) || 1.0;
                playBtn.innerHTML = icons.pause;
                state.currentAudio = audio;
                state.currentAudioBtn = playBtn;
                
                const playPromise = audio.play();
                if (playPromise !== undefined) {
                    playPromise.catch((err) => {
                        console.warn("Audio playback failed for", audioUrl, err);
                        playBtn.innerHTML = icons.play;
                        if (state.currentAudio === audio) {
                            state.currentAudio = null;
                            state.currentAudioBtn = null;
                        }
                    });
                }
            } else {
                audio.pause();
                playBtn.innerHTML = icons.play;
                state.currentAudio = null;
                state.currentAudioBtn = null;
            }
        });
        
        slider.addEventListener("mousedown", () => slider.dragging = true);
        slider.addEventListener("mouseup", () => {
            slider.dragging = false;
            audio.currentTime = slider.value;
        });
        slider.addEventListener("change", () => {
            audio.currentTime = slider.value;
        });
        
        speedSelect.addEventListener("change", () => {
            audio.playbackRate = parseFloat(speedSelect.value);
        });
    }

    /* -------------------------------------------------------------
       5. DATA PREPROCESSING & DYNAMIC SIDEBAR
       ------------------------------------------------------------- */
    function cleanQuestionText(qText) {
        if (!qText) return "";
        let clean = qText.trim();
        clean = clean.replace(/<strong[^>]*>\s*(Example|EXAMPLE)\s*\d+\s*(:\s*)?<\/strong>/gi, "");
        clean = clean.replace(/<strong[^>]*>\s*<span[^>]*>\s*(Example|EXAMPLE)\s*\d+\s*<\/span>\s*<\/strong>/gi, "");
        clean = clean.replace(/<strong[^>]*>\s*Question:\s*<\/strong>/gi, "");
        clean = clean.replace(/^(Example|EXAMPLE)\s*\d+(\s*:\s*)?/gi, "");
        clean = clean.replace(/^Question\s*:\s*/gi, "");
        clean = clean.replace(/^(<br\s*\/?>|&nbsp;|\s)+/gi, "");
        clean = clean.replace(/(<br\s*\/?>|&nbsp;|\s)+$/gi, "");
        clean = clean.replace(/^<strong[^>]*>\s*<\/strong>/gi, "");
        clean = clean.replace(/^<em[^>]*>\s*<\/em>/gi, "");
        clean = clean.replace(/^(<br\s*\/?>|&nbsp;|\s)+/gi, "").trim();
        return clean;
    }

    function normalizeChoices(choicesObj) {
        let parts = [];
        const keys = Object.keys(choicesObj).sort();
        
        keys.forEach(k => {
            let val = choicesObj[k].trim();
            let cleanVal = val.replace(/<[^>]+>/g, "").replace(/&nbsp;/g, " ").trim();
            let labelRegex = new RegExp("^" + k + "\\s*\\.\\s*", "i");
            if (!labelRegex.test(cleanVal)) {
                parts.push(k + ". " + cleanVal);
            } else {
                let textWithoutLabel = cleanVal.replace(labelRegex, "").trim();
                parts.push(k + ". " + textWithoutLabel);
            }
        });
        
        let combined = "\t" + parts.join("\t");
        let aMatch = combined.match(/(?<=\t)A\s*\.\s*([\s\S]*?)(?=\tB\s*\.\s*|$)/i);
        let bMatch = combined.match(/(?<=\t)B\s*\.\s*([\s\S]*?)(?=\tC\s*\.\s*|$)/i);
        let cMatch = combined.match(/(?<=\t)C\s*\.\s*([\s\S]*?)(?=\tD\s*\.\s*|$)/i);
        let dMatch = combined.match(/(?<=\t)D\s*\.\s*([\s\S]*?)$/i);
        
        let result = {
            'A': aMatch ? aMatch[1].trim() : "",
            'B': bMatch ? bMatch[1].trim() : "",
            'C': cMatch ? cMatch[1].trim() : "",
            'D': dMatch ? dMatch[1].trim() : ""
        };
        
        Object.keys(result).forEach(k => {
            let text = result[k];
            text = text.replace(/\s+/g, " ").trim();
            text = text.replace(/&amp;/g, "&").replace(/&quot;/g, '"');
            result[k] = text;
        });
        
        return result;
    }

    const p3Data = window.part03Data || (typeof PART03_DATA !== 'undefined' ? PART03_DATA : null);
    if (p3Data) {
        state.part03Data = p3Data;
        window.part03Data = p3Data;
        
        state.part03Data.forEach(item => {
            if (item.examples && item.examples.length > 0) {
                item.examples.forEach(ex => {
                    if (ex.questions) {
                        // It is an example set for topics
                        ex.questions.forEach(eq => {
                            eq.question = cleanQuestionText(eq.question);
                            if (eq.choices) eq.choices = normalizeChoices(eq.choices);
                        });
                    } else {
                        // It is a single example for subsections
                        ex.question = cleanQuestionText(ex.question);
                        if (ex.choices) {
                            ex.choices = normalizeChoices(ex.choices);
                        }
                    }
                });
            }

            if (item.practice && item.practice.length > 0) {
                item.practice.forEach(q => {
                    q.question = cleanQuestionText(q.question);
                    if (q.choices) {
                        q.choices = normalizeChoices(q.choices);
                    }
                });
            }
        });

        initializePart03Sidebar();
        updateRouteProgress();
    }

    function initializePart03Sidebar() {
        if (!state.part03Data) return;
        conceptsNavList.innerHTML = "";
        topicsNavList.innerHTML = "";

        // Render Dạng câu hỏi (concepts) using the category tree
        categoryTree.forEach(node => {
            if (node.id === "overview") return;
            if (node.type === "item") {
                const submenuItem = document.createElement("div");
                submenuItem.className = "submenu-item";
                submenuItem.setAttribute("data-id", node.id);

                const locked = isContentLocked(3, node.id);
                let text = node.title.toUpperCase();
                if (locked) {
                    text += " 🔒";
                }
                submenuItem.textContent = text;

                submenuItem.addEventListener("click", (e) => {
                    e.stopPropagation();
                    if (isContentLocked(3, node.id)) {
                        window.showPaywallModal(() => loadSection(node.id), "Phần 03 hiện đang tạm khoá cho tài khoản của bạn. Vui lòng hoàn thành các bài học hiện tại hoặc liên hệ giáo viên để được mở thêm!");
                        return;
                    }
                    loadSection(node.id);
                });
                conceptsNavList.appendChild(submenuItem);
            } else if (node.type === "group") {
                const groupHeader = document.createElement("div");
                groupHeader.className = "sidebar-group-header";
                groupHeader.textContent = node.title.toUpperCase();
                conceptsNavList.appendChild(groupHeader);

                node.items.forEach(item => {
                    const submenuItem = document.createElement("div");
                    submenuItem.className = "submenu-item group-item";
                    submenuItem.setAttribute("data-id", item.id);

                    const locked = isContentLocked(3, item.id);
                    let text = item.title.toUpperCase();
                    if (locked) {
                        text += " 🔒";
                    }
                    submenuItem.textContent = text;

                    submenuItem.addEventListener("click", (e) => {
                        e.stopPropagation();
                        if (isContentLocked(3, item.id)) {
                            window.showPaywallModal(() => loadSection(item.id), "Phần 03 hiện đang tạm khoá cho tài khoản của bạn. Vui lòng hoàn thành các bài học hiện tại hoặc liên hệ giáo viên để được mở thêm!");
                            return;
                        }
                        loadSection(item.id);
                    });
                    conceptsNavList.appendChild(submenuItem);

                });
            }
        });

        // Render Chủ đề nghe (topics)
        state.part03Data.forEach(item => {
            if (item.type === "topic" || item.type === "test") {
                const submenuItem = document.createElement("div");
                submenuItem.className = "submenu-item";
                submenuItem.setAttribute("data-id", item.id);

                const locked = isContentLocked(3, item.id);
                let text = item.title.toUpperCase();
                if (locked) {
                    text += " 🔒";
                }
                submenuItem.textContent = text;

                submenuItem.addEventListener("click", (e) => {
                    e.stopPropagation();
                    if (isContentLocked(3, item.id)) {
                        window.showPaywallModal(() => loadSection(item.id), "Phần 03 hiện đang tạm khoá cho tài khoản của bạn. Vui lòng hoàn thành các bài học hiện tại hoặc liên hệ giáo viên để được mở thêm!");
                        return;
                    }
                    loadSection(item.id);
                });

                topicsNavList.appendChild(submenuItem);
            }
        });
    }


    if (window.part04Data) {
        state.part04Data = window.part04Data;
        
        state.part04Data.forEach(item => {
            if (item.examples && item.examples.length > 0) {
                item.examples.forEach(ex => {
                    if (ex.questions) {
                        // It is an example set for topics
                        ex.questions.forEach(eq => {
                            eq.question = cleanQuestionText(eq.question);
                            if (eq.choices) eq.choices = normalizeChoices(eq.choices);
                        });
                    } else {
                        // It is a single example for subsections
                        ex.question = cleanQuestionText(ex.question);
                        if (ex.choices) {
                            ex.choices = normalizeChoices(ex.choices);
                        }
                    }
                });
            }

            if (item.practice && item.practice.length > 0) {
                item.practice.forEach(q => {
                    q.question = cleanQuestionText(q.question);
                    if (q.choices) {
                        q.choices = normalizeChoices(q.choices);
                    }
                });
            }
        });

        initializePart01Sidebar();
        initializePart02Sidebar();
        initializePart04Sidebar();
        updateRouteProgress();
    }

    
    function initializePart01Sidebar() {
        if (!part1ConceptsNavList || !part1TopicsNavList) return;

        part1ConceptsNavList.innerHTML = "";
        part1TopicsNavList.innerHTML = "";

        categoryTreeP1.forEach(node => {
            if (node.id === "overview") return;
            if (node.type === "item") {
                const submenuItem = document.createElement("div");
                submenuItem.className = "submenu-item";
                submenuItem.setAttribute("data-id", node.id);

                const locked = isContentLocked(1, node.id);
                let text = node.title.toUpperCase();
                if (locked) {
                    text += " 🔒";
                }

                submenuItem.innerHTML = `<span class="submenu-dot"></span><span class="submenu-text">${text}</span>`;

                submenuItem.addEventListener("click", (e) => {
                    e.stopPropagation();
                    if (isContentLocked(1, node.id)) {
                        window.showPaywallModal(() => loadSectionP1(node.id), "Phần học này hiện đang tạm khoá cho tài khoản của bạn. Vui lòng hoàn thành các bài học hiện tại hoặc liên hệ giáo viên để được mở thêm!");
                        return;
                    }
                    loadSectionP1(node.id, "theory");
                });

                part1ConceptsNavList.appendChild(submenuItem);

            }
        });

        // Render Tests for Part 1
        if (window.part01Data) {
            window.part01Data.forEach(section => {
                if (section.type === "test") {
                    const submenuItem = document.createElement("div");
                    submenuItem.className = "submenu-item";
                    submenuItem.setAttribute("data-id", section.id);

                    const testLocked = isContentLocked(1, section.id);
                    let text = section.title.toUpperCase();
                    if (testLocked) {
                        text += " 🔒";
                    }

                    submenuItem.innerHTML = `<span class="submenu-dot"></span><span class="submenu-text">${text}</span>`;

                    submenuItem.addEventListener("click", (e) => {
                        e.stopPropagation();
                        if (isContentLocked(1, section.id)) {
                            window.showPaywallModal(() => loadSectionP1(section.id), "Phần luyện tập này hiện đang tạm khoá cho tài khoản của bạn. Vui lòng hoàn thành các bài học hiện tại hoặc liên hệ giáo viên để được mở thêm!");
                            return;
                        }
                        loadSectionP1(section.id);
                    });

                    part1TopicsNavList.appendChild(submenuItem);
                }
            });
        }
    }

    function initializePart04Sidebar() {
        if (!part4ConceptsNavList || !part4TopicsNavList) return;

        part4ConceptsNavList.innerHTML = "";
        part4TopicsNavList.innerHTML = "";

        // Render Dạng câu hỏi (concepts) using the category tree P4
        categoryTreeP4.forEach(node => {
            if (node.id === "overview") return;
            if (node.type === "item") {
                const submenuItem = document.createElement("div");
                submenuItem.className = "submenu-item";
                submenuItem.setAttribute("data-id", node.id);

                const locked = isContentLocked(4, node.id);
                let text = node.title.toUpperCase();
                if (locked) {
                    text += " 🔒";
                }
                submenuItem.textContent = text;

                submenuItem.addEventListener("click", (e) => {
                    e.stopPropagation();
                    if (isContentLocked(4, node.id)) {
                        window.showPaywallModal(() => loadSectionP4(node.id), "Phần 04 hiện đang tạm khoá cho tài khoản của bạn. Vui lòng hoàn thành các bài học hiện tại hoặc liên hệ giáo viên để được mở thêm!");
                        return;
                    }
                    loadSectionP4(node.id);
                });
                part4ConceptsNavList.appendChild(submenuItem);
            } else if (node.type === "group") {
                const groupHeader = document.createElement("div");
                groupHeader.className = "sidebar-group-header";
                groupHeader.textContent = node.title.toUpperCase();
                part4ConceptsNavList.appendChild(groupHeader);

                node.items.forEach(item => {
                    const submenuItem = document.createElement("div");
                    submenuItem.className = "submenu-item group-item";
                    submenuItem.setAttribute("data-id", item.id);

                    const locked = isContentLocked(4, item.id);
                    let text = item.title.toUpperCase();
                    if (locked) {
                        text += " 🔒";
                    }
                    submenuItem.textContent = text;

                    submenuItem.addEventListener("click", (e) => {
                        e.stopPropagation();
                        if (isContentLocked(4, item.id)) {
                            window.showPaywallModal(() => loadSectionP4(item.id), "Phần 04 hiện đang tạm khoá cho tài khoản của bạn. Vui lòng hoàn thành các bài học hiện tại hoặc liên hệ giáo viên để được mở thêm!");
                            return;
                        }
                        loadSectionP4(item.id);
                    });
                    part4ConceptsNavList.appendChild(submenuItem);
                });
            }
        });

        // Render Bài Test ETS (topics)
        state.part04Data.forEach(item => {
            if (item.type === "test") {
                const submenuItem = document.createElement("div");
                submenuItem.className = "submenu-item";
                submenuItem.setAttribute("data-id", item.id);

                const locked = isContentLocked(4, item.id);
                let text = item.title.toUpperCase();
                if (locked) {
                    text += " 🔒";
                }
                submenuItem.textContent = text;

                submenuItem.addEventListener("click", (e) => {
                    e.stopPropagation();
                    if (isContentLocked(4, item.id)) {
                        window.showPaywallModal(() => loadSectionP4(item.id), "Phần 04 hiện đang tạm khoá cho tài khoản của bạn. Vui lòng hoàn thành các bài học hiện tại hoặc liên hệ giáo viên để được mở thêm!");
                        return;
                    }
                    loadSectionP4(item.id);
                });

                part4TopicsNavList.appendChild(submenuItem);
            }
        });
    }

    function loadSection(id, requestedTab = null) {
        if (isContentLocked(3, id)) {
            window.showPaywallModal(() => loadSection(id, requestedTab), "Phần 03 hiện đang tạm khoá cho tài khoản của bạn. Vui lòng hoàn thành các bài học hiện tại hoặc liên hệ giáo viên để được mở thêm!");
            return;
            if (false) {
                sessionStorage.setItem("portal_unlocked_v2", "true");
                alert("Mở khóa thành công!");
                initializePart03Sidebar();
    initializePart01Sidebar();
    if (typeof initializePart02Sidebar === 'function') initializePart02Sidebar();
    initializePart04Sidebar(); // Refresh sidebar to remove locks
            } else {
                if (pass !== null) {
                    alert("Mật khẩu không chính xác!");
                }
                // Fallback to active section or overview
                const fallbackId = state.part03ActiveSection && state.part03ActiveSection !== id ? state.part03ActiveSection : "overview";
                document.querySelectorAll(".submenu-item").forEach(item => {
                    if (item.getAttribute("data-id") === fallbackId) {
                        item.classList.add("active");
                    } else {
                        item.classList.remove("active");
                    }
                });
                return;
            }
        }
        
        state.part03ActiveSection = id;
        
        if (state.activeView !== "part3") {
            switchView("part3");
        }
        
        document.querySelectorAll(".submenu-item").forEach(item => {
            const dataId = item.getAttribute("data-id");
            if (requestedTab === "trabai") {
                if (dataId === id + "_trabai") {
                    item.classList.add("active");
                } else {
                    item.classList.remove("active");
                }
            } else if (requestedTab === "dictation") {
                if (dataId === id + "_dictation") {
                    item.classList.add("active");
                } else {
                    item.classList.remove("active");
                }
            } else {
                if (dataId === id) {
                    item.classList.add("active");
                } else {
                    item.classList.remove("active");
                }
            }
        });
        
        const isGeneral = id === "overview" || id === "tips";
        const panelSectionsBar = document.getElementById("panel-sections-bar");
        if (panelSectionsBar) {
            panelSectionsBar.style.display = isGeneral ? "none" : "flex";
        }
        
        const section = state.part03Data.find(item => item.id === id);
        if (!section) return;
        
        // Override section title using category tree mapping
        let displayTitle = section.title;
        let parentText = "Lý thuyết chung";
        
        let foundNode = null;
        categoryTree.forEach(node => {
            if (node.type === "item" && node.id === id) {
                foundNode = node;
                parentText = "Tổng quan";
            } else if (node.type === "group") {
                const match = node.items.find(item => item.id === id);
                if (match) {
                    foundNode = match;
                    parentText = node.title;
                }
            }
        });
        
        if (foundNode) {
            displayTitle = foundNode.title;
        } else if (section.type === "topic" || section.type === "test") {
            parentText = "Luyện tập ETS 2024";
            displayTitle = section.title;
        }
        
        breadParent.textContent = parentText;
        breadCurrent.textContent = displayTitle;
        panelTitle.textContent = section.title;
        
        const hasTheory = section.theory && section.theory.length > 0;
        const theoryTabBtn = document.getElementById("sec-btn-theory");
        if (theoryTabBtn) {
            if (hasTheory) {
                theoryTabBtn.classList.remove("hidden");
            } else {
                theoryTabBtn.classList.add("hidden");
            }
        }

        const hasVocabulary = section.vocabulary && section.vocabulary.length > 0;
        const vocabularyTabBtn = document.getElementById("sec-btn-vocabulary");
        if (vocabularyTabBtn) {
            if (hasVocabulary) {
                vocabularyTabBtn.classList.remove("hidden");
            } else {
                vocabularyTabBtn.classList.add("hidden");
            }
        }

        const hasExamples = section.examples && section.examples.length > 0;
        const examplesTabBtn = document.getElementById("sec-btn-examples");
        if (examplesTabBtn) {
            if (hasExamples) {
                examplesTabBtn.classList.remove("hidden");
            } else {
                examplesTabBtn.classList.add("hidden");
            }
        }

        const hasPractice = (section.practice && section.practice.length > 0) || (section.practice_sets && section.practice_sets.length > 0);
        const practiceTabBtn = document.getElementById("sec-btn-practice");
        if (practiceTabBtn) {
            if (hasPractice) {
                practiceTabBtn.classList.remove("hidden");
            } else {
                practiceTabBtn.classList.add("hidden");
            }
        }

        const hasTrabai = (section.vocabulary && section.vocabulary.length > 0) || (window.part03TraBaiData && window.part03TraBaiData.some(item => item.sectionId === id));
        const trabaiTabBtn = document.getElementById("sec-btn-trabai");
        if (trabaiTabBtn) {
            if (hasTrabai) {
                trabaiTabBtn.classList.remove("hidden");
            } else {
                trabaiTabBtn.classList.add("hidden");
            }
        }

        const hasDictation = window.part03DictationData && window.part03DictationData[id] && window.part03DictationData[id].length > 0;
        const dictationTabBtn = document.getElementById("sec-btn-dictation");
        if (dictationTabBtn) {
            if (hasDictation) {
                dictationTabBtn.classList.remove("hidden");
            } else {
                dictationTabBtn.classList.add("hidden");
            }
        }

        // Auto-switch to requestedTab or the first tab that has content
        let targetTab = requestedTab || "theory";
        if (!requestedTab) {
            if (section.theory && section.theory.length > 0) {
                targetTab = "theory";
            } else if (section.vocabulary && section.vocabulary.length > 0) {
                targetTab = "vocabulary";
            } else if (section.examples && section.examples.length > 0) {
                targetTab = "examples";
            } else if ((section.practice && section.practice.length > 0) || (section.practice_sets && section.practice_sets.length > 0)) {
                targetTab = "practice";
            }
        }
        state.part03ActiveTab = targetTab;
        
        renderPanelTab(state.part03ActiveTab);
    }
    
    panelTabBtns.forEach(btn => {
        btn.addEventListener("click", () => {
            const sec = btn.getAttribute("data-section");
            state.part03ActiveTab = sec;
            renderPanelTab(sec);
        });
    });

    function renderPanelTab(tabName) {
        stopAudio();
        
        panelTabs.forEach(tab => {
            if (tab.id === `sec-${tabName}`) {
                tab.classList.add("active");
            } else {
                tab.classList.remove("active");
            }
        });
        
        panelTabBtns.forEach(b => {
            if (b.getAttribute("data-section") === tabName) {
                b.classList.add("active");
            } else {
                b.classList.remove("active");
            }
        });

        // Sync active state in sidebar (highlighting question item vs its trabai / dictation sub-item)
        if (conceptsNavList) {
            const secId = state.part03ActiveSection;
            const mainItem = conceptsNavList.querySelector(`.submenu-item[data-id="${secId}"]`);
            const trabaiItem = conceptsNavList.querySelector(`.submenu-item[data-id="${secId}_trabai"]`);
            const dictationItem = conceptsNavList.querySelector(`.submenu-item[data-id="${secId}_dictation"]`);
            if (mainItem) mainItem.classList.toggle("active", tabName !== "trabai" && tabName !== "dictation");
            if (trabaiItem) trabaiItem.classList.toggle("active", tabName === "trabai");
            if (dictationItem) dictationItem.classList.toggle("active", tabName === "dictation");
        }
        
        const section = state.part03Data.find(item => item.id === state.part03ActiveSection);
        if (!section) return;
        
        if (tabName === "theory") {
            renderTheory(section);
        } else if (tabName === "vocabulary") {
            renderVocabulary(section);
        } else if (tabName === "trabai") {
            renderTraBaiP3(section);
        } else if (tabName === "examples") {
            renderExamples(section);
        } else if (tabName === "practice") {
            renderPractice(section);
        } else if (tabName === "dictation") {
            renderDictationP3(section);
        }
    }

    /* -------------------------------------------------------------
       5.5 TRANSLATION HTML BUILDERS
       ------------------------------------------------------------- */
    function renderQuestionTextHtml(q, idLabel, textPrefix = "") {
        let qText = q.question;
        if (qText) {
            qText = qText.replace(/^(?:<[^>]*>)?\s*Question\s*\d+[\.\:]\s*(?:<\/[^>]*>)?\s*/i, "");
            if (qText.includes("PRACTICE") || qText.includes("Example") || qText.includes("EXAMPLE")) {
                textPrefix = "";
            }
        }
        const qViet = q.vietnamese_question || "";
        
        let graphicHtml = "";
        const lowerQText = (qText || "").toLowerCase();
        const lowerQViet = (qViet || "").toLowerCase();
        const isVisual = lowerQText.includes("look at the graphic") || 
                         lowerQText.includes("look at the map") ||
                         lowerQText.includes("look at the schedule") ||
                         lowerQText.includes("look at the chart") ||
                         lowerQText.includes("look at the diagram") ||
                         lowerQViet.includes("quan sát hình") ||
                         lowerQViet.includes("nhìn vào hình") ||
                         lowerQViet.includes("quan sát sơ đồ") ||
                         lowerQViet.includes("nhìn vào sơ đồ");
                         
        if (isVisual) {
            const CROPPED_GRAPHICS = {
                327: "data/graphics/Slide327.png",
                336: "data/graphics/Slide336.png",
                436: "data/graphics/Slide436.png",
                441: "data/graphics/Slide441.png",
                455: "data/graphics/Slide455.png",
                481: "data/graphics/Slide481.png",
                490: "data/graphics/Slide490.png",
                540: "data/graphics/Slide540.png"
            };
            const imgSrc = q.graphic || q.image || CROPPED_GRAPHICS[q.slide_index] || null;
            if (imgSrc) {
                graphicHtml = `
                    <div class="visual-graphic-container" style="margin: 16px 0; text-align: center; width: 100%;">
                        <img class="visual-graphic-img" 
                             src="${imgSrc}" 
                             onerror="this.style.display='none';"
                             style="max-width: 100%; max-height: 450px; border: 2px solid var(--border); border-radius: 8px; box-shadow: 0 4px 12px rgba(0,0,0,0.15); display: block; margin: 0 auto;" 
                             alt="Look at the graphic">
                    </div>
                `;
            }
        }

        if (!qViet) {
            return `
                <div class="question-text" style="font-size: 1.25rem; font-weight: 700; line-height: 1.5; color: var(--text-main); margin-bottom: 16px;">${textPrefix}${qText}</div>
                ${graphicHtml}
            `;
        }
        
        return `
            <div class="question-text-wrapper" style="cursor: pointer; width: 100%;" onclick="const t = this.querySelector('.q-trans'); t.style.display = t.style.display === 'block' ? 'none' : 'block'; event.stopPropagation();" title="Click vào câu hỏi để xem dịch nghĩa">
                <div class="question-text" style="margin-bottom: 16px; text-align: left; width: 100%; font-size: 1.25rem; font-weight: 700; line-height: 1.5; color: var(--text-main);">
                    ${textPrefix}${qText}
                </div>
                <div class="q-trans" style="display: none;">
                    ${qViet}
                </div>
            </div>
            ${graphicHtml}
        `;
    }

    function renderChoicesHtml(q, isReview = false, userAnswer = null) {
        let choicesHtml = "";
        Object.keys(q.choices).forEach(key => {
            const optText = q.choices[key];
            const optViet = q.vietnamese_choices ? q.vietnamese_choices[key] : "";
            
            let extraClass = "";
            if (isReview) {
                extraClass = "checked-done";
                if (key === q.answer) {
                    extraClass += " correct";
                } else if (key === userAnswer) {
                    extraClass += " incorrect";
                }
            }
            
            let transDiv = "";
            if (optViet) {
                transDiv = `
                    <div class="c-trans" style="display: none; color: var(--color-purple); font-size: 0.88rem; font-style: italic; margin-top: 6px; text-align: left; width: 100%; border-left: 2px solid var(--color-purple); padding-left: 8px; line-height: 1.4; font-weight: 500;">
                        ${optViet}
                    </div>
                `;
            }
            
            choicesHtml += `
                <button class="choice-option ${extraClass}" data-key="${key}" data-slide="${q.slide_index}" data-q-slide="${q.slide_index}" style="display: flex; flex-direction: column; align-items: flex-start; padding: 12px 16px; width: 100%;">
                    <div style="display: flex; align-items: center; width: 100%;">
                        <div class="choice-radio-circle"></div>
                        <div class="choice-letter" style="margin-right: 12px; flex-shrink: 0;">${key}</div>
                        <div class="choice-text" style="flex: 1; text-align: left; font-weight: 500; padding-right: 8px;">${optText}</div>
                    </div>
                    ${transDiv}
                </button>
            `;
        });
        return choicesHtml;
    }

    function renderTranscriptHtml(transcriptList, vietTranscriptList, audioFile) {
        let html = "";
        const activePart = state.currentPart || "part03";
        transcriptList.forEach((line, idx) => {
            const lineViet = vietTranscriptList && vietTranscriptList[idx] ? vietTranscriptList[idx] : "";
            let transHtml = "";
            if (lineViet) {
                const cleanViet = lineViet.replace(/^[A-Za-z0-9]+[-A-Za-z0-9]*\s*:\s*/, "");
                const highlightedViet = cleanViet.replace(/(\(\d+\)[^.?!]*(?:[.?!]|$))/g, '<strong style="color: #ff3333; font-style: italic;">$1</strong>');
                transHtml = `<div class="line-trans-text" style="color: var(--text-muted); font-size: 0.94rem; font-style: italic; margin-top: 6px; border-left: 2px solid var(--border); padding-left: 10px; line-height: 1.55;">${highlightedViet}</div>`;
            }
            let speakerPrefix = "";
            let bodyRaw = line;
            const spMatch = line.match(/^(?:<strong>)?([A-Za-z0-9]+[-A-Za-z0-9]*)(?:<\/strong>)?\s*:\s*/i);
            if (spMatch) {
                speakerPrefix = `<strong style="color: var(--accent-ink); font-weight: 700;">${spMatch[1]}:</strong> `;
                bodyRaw = line.slice(spMatch[0].length);
            }
            let formattedBody = bodyRaw.replace(/(\(\d+\)[^.?!]*(?:[.?!]|$))/g, '<strong style="color: #ff3333; font-style: italic;">$1</strong>');
            const finalLine = (audioFile && window.clickableTranscript && typeof window.clickableTranscript.wrapLineHtml === "function")
                ? window.clickableTranscript.wrapLineHtml(formattedBody, speakerPrefix, audioFile, idx, activePart)
                : (speakerPrefix + formattedBody);
            html += `
                <div class="transcript-line-wrapper" style="margin-bottom: 14px; padding-bottom: 10px; border-bottom: 1px dashed var(--border); text-align: left;">
                    <p class="transcript-line" style="margin: 0; font-size: 0.98rem; font-weight: 400; line-height: 1.65; color: var(--text-main);">${finalLine}</p>
                    ${transHtml}
                </div>
            `;
        });
        return html;
    }

    function renderScriptCardHtml(idLabel, transcriptHtml, explanationHtml) {
        return `
            <div class="reveal-script-card hidden" id="reveal-card-${idLabel}">
                <div class="reveal-header" id="header-reveal-${idLabel}">
                    <span><strong>📄 TRANSCRIPT & GIẢI THÍCH ĐÁP ÁN</strong></span>
                    ${icons.chevronDown}
                </div>
                <div class="reveal-content" id="reveal-content-${idLabel}" style="padding: 20px; text-align: left;">
                    ${explanationHtml}
                    <h4 style="margin: 22px 0 14px 0; font-size: 0.98rem; font-weight: 700; text-transform: uppercase; color: var(--color-purple); display: flex; align-items: center; gap: 8px; border-bottom: 1px solid var(--border); padding-bottom: 8px; letter-spacing: 0.02em;">
                        🎤 TRANSCRIPT BÀI NGHE
                    </h4>
                    ${transcriptHtml}
                </div>
            </div>
        `;
    }

    function hookScriptCardToggler(idLabel) {
        setTimeout(() => {
            const revHeader = document.getElementById(`header-reveal-${idLabel}`);
            const revContent = document.getElementById(`reveal-content-${idLabel}`);
            if (revHeader && revContent) {
                revHeader.addEventListener("click", () => {
                    revContent.classList.toggle("open");
                    const svg = revHeader.querySelector("svg");
                    if (svg) {
                        if (revContent.classList.contains("open")) {
                            svg.outerHTML = icons.chevronUp;
                        } else {
                            svg.outerHTML = icons.chevronDown;
                        }
                    }
                });
            }
        }, 50);
    }

    /* -------------------------------------------------------------
       6. RENDERING DETAILS (THEORY, VOCABULARY, EXAMPLES, PRACTICE)
       ------------------------------------------------------------- */
    
    // A. THEORY
    function renderTheory(section) {
        theoryContentArea.innerHTML = "";
        
        if (!section.theory || section.theory.length === 0) {
            theoryContentArea.innerHTML = "<p style='color: var(--text-muted); font-weight: 700;'>Không có lý thuyết cho phần này.</p>";
            return;
        }
        
        // Custom interactive landing page for Section Overview (Inspired by Speaking website design elements)
        if (section.id === "overview") {
            theoryContentArea.innerHTML = `
                <style>
                    .overview-hero-p3 {
                        background: linear-gradient(135deg, #0f172a 0%, #1e1b4b 50%, #4338ca 100%);
                        color: white; padding: 45px 40px; border-radius: 20px; position: relative; overflow: hidden;
                        box-shadow: 0 20px 40px rgba(0,0,0,0.25); margin-bottom: 40px; border: 1px solid rgba(255, 255, 255, 0.1);
                    }
                    .overview-hero-p3::before {
                        content: ''; position: absolute; top: -50%; left: -50%; width: 200%; height: 200%;
                        background: radial-gradient(circle, rgba(99, 102, 241, 0.2) 0%, transparent 60%); pointer-events: none;
                    }
                    .overview-tag {
                        display: inline-flex; align-items: center; gap: 8px; background: rgba(99, 102, 241, 0.2);
                        color: #a5b4fc; padding: 8px 18px; border-radius: 30px; font-size: 0.85rem; font-weight: 800;
                        text-transform: uppercase; letter-spacing: 0.1em; margin-bottom: 20px; border: 1px solid rgba(99, 102, 241, 0.3);
                        backdrop-filter: blur(10px);
                    }
                    .overview-title {
                        font-size: 2.8rem; font-weight: 900; background: linear-gradient(to right, #ffffff, #a5b4fc);
                        -webkit-background-clip: text; -webkit-text-fill-color: transparent; margin-bottom: 15px; letter-spacing: -0.02em;
                    }
                    .overview-desc {
                        color: #cbd5e1; font-size: 1.15rem; line-height: 1.7; max-width: 750px; margin-bottom: 35px;
                    }
                    .stats-container { display: flex; gap: 20px; flex-wrap: wrap; }
                    .stat-card {
                        flex: 1; min-width: 200px; background: rgba(255, 255, 255, 0.04); border: 1px solid rgba(255, 255, 255, 0.08);
                        border-radius: 16px; padding: 22px; display: flex; align-items: center; gap: 18px;
                        transition: all 0.3s ease; backdrop-filter: blur(10px);
                    }
                    .stat-card:hover {
                        background: rgba(255, 255, 255, 0.08); transform: translateY(-5px);
                        border-color: rgba(99, 102, 241, 0.5); box-shadow: 0 12px 24px rgba(0,0,0,0.2);
                    }
                    .stat-icon {
                        width: 52px; height: 52px; background: rgba(99, 102, 241, 0.15); color: #818cf8;
                        border-radius: 14px; display: flex; align-items: center; justify-content: center; border: 1px solid rgba(99, 102, 241, 0.2);
                    }
                    .stat-info strong { font-size: 1.3rem; display: block; color: white; margin-bottom: 5px; font-weight: 800; }
                    .stat-info span { font-size: 0.9rem; color: #94a3b8; font-weight: 500; }
                    
                    .rules-header {
                        font-size: 1.6rem; font-weight: 900; margin-bottom: 25px; display: flex; align-items: center; gap: 12px; color: var(--text-main);
                    }
                    .rules-header span {
                        background: linear-gradient(135deg, #6366f1, #a855f7); -webkit-background-clip: text; -webkit-text-fill-color: transparent;
                    }
                    .rule-card {
                        background: var(--bg-card); border: 1px solid var(--border); padding: 30px; border-radius: 20px;
                        transition: all 0.4s cubic-bezier(0.175, 0.885, 0.32, 1.275); position: relative; overflow: hidden;
                        box-shadow: 0 4px 12px rgba(0,0,0,0.05);
                    }
                    .rule-card::before {
                        content: ''; position: absolute; top: 0; left: 0; width: 100%; height: 5px;
                        background: linear-gradient(90deg, #6366f1, #a855f7); opacity: 0; transition: opacity 0.3s ease;
                    }
                    .rule-card:hover {
                        transform: translateY(-8px); box-shadow: 0 20px 40px rgba(0,0,0,0.12); border-color: rgba(99, 102, 241, 0.3);
                    }
                    .rule-card:hover::before { opacity: 1; }
                    .rule-icon {
                        width: 54px; height: 54px; background: rgba(99, 102, 241, 0.1); color: #6366f1;
                        border-radius: 16px; display: flex; align-items: center; justify-content: center; margin-bottom: 20px;
                    }
                    .rule-card h4 { font-size: 1.25rem; font-weight: 800; color: var(--text-main); margin-bottom: 12px; letter-spacing: -0.01em; }
                    .rule-card p { font-size: 1.05rem; color: var(--text-muted); line-height: 1.7; margin: 0; }
                </style>

                <div class="overview-hero-p3">
                    <div class="overview-tag">
                        <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.5"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>
                        Part 03: Short Conversations
                    </div>
                    <h2 class="overview-title">TỔNG QUAN NỘI DUNG PHẦN 03</h2>
                    <p class="overview-desc">Học cách nghe hiểu các cuộc đối thoại ngắn, nắm bắt từ khóa và phản xạ chọn đáp án nhanh chóng trong bài nghe.</p>
                    
                    <div class="stats-container">
                        <div class="stat-card">
                            <div class="stat-icon"><svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg></div>
                            <div class="stat-info">
                                <strong>39 Câu Hỏi</strong>
                                <span>Từ câu 32 đến câu 70</span>
                            </div>
                        </div>
                        <div class="stat-card">
                            <div class="stat-icon"><svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg></div>
                            <div class="stat-info">
                                <strong>13 Đoạn Thoại</strong>
                                <span>Cuộc trò chuyện ngắn</span>
                            </div>
                        </div>
                        <div class="stat-card">
                            <div class="stat-icon"><svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg></div>
                            <div class="stat-info">
                                <strong>2 - 3 Người</strong>
                                <span>Số lượng người nói</span>
                            </div>
                        </div>
                    </div>
                </div>

                <div class="rules-header">
                    <svg viewBox="0 0 24 24" width="32" height="32" fill="none" stroke="var(--accent-ink)" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="18" rx="2" ry="2"/><line x1="9" y1="9" x2="15" y2="9"/><line x1="9" y1="13" x2="15" y2="13"/><line x1="9" y1="17" x2="15" y2="17"/></svg> 
                    <span>CẤU TRÚC VÀ CÁC QUY TẮC TRỌNG TÂM</span>
                </div>

                <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(240px, 1fr)); gap: 20px; margin-bottom: 40px;">
                    <div class="rule-card">
                        <div class="rule-icon"><svg viewBox="0 0 24 24" width="28" height="28" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg></div>
                        <h4>13 Đoạn Hội Thoại</h4>
                        <p>Mỗi đoạn hội thoại gồm 03 câu hỏi đi kèm. Nội dung thường xoay quanh các tình huống trong công việc và đời sống hàng ngày như họp hành, mua sắm, dịch vụ...</p>
                    </div>
                    <div class="rule-card">
                        <div class="rule-icon"><svg viewBox="0 0 24 24" width="28" height="28" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 18v-6a9 9 0 0 1 18 0v6"/><path d="M21 19a2 2 0 0 1-2 2h-1a2 2 0 0 1-2-2v-3a2 2 0 0 1 2-2h3zM3 19a2 2 0 0 0 2 2h1a2 2 0 0 0 2-2v-3a2 2 0 0 0-2-2H3z"/></svg></div>
                        <h4>Chỉ Được Nghe 1 Lần</h4>
                        <p>Thí sinh không được nghe lại lần thứ hai. Hãy tập trung cao độ ngay khi âm thanh bắt đầu phát và không phân tâm khi bỏ lỡ từ khóa.</p>
                    </div>
                    <div class="rule-card">
                        <div class="rule-icon"><svg viewBox="0 0 24 24" width="28" height="28" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/></svg></div>
                        <h4>Tận Dụng Thời Gian Chờ</h4>
                        <p>Trong khi băng đọc câu hỏi, hãy tranh thủ đánh dấu đáp án và <strong>đọc trước bộ câu hỏi tiếp theo</strong> để dự đoán nội dung hội thoại sắp nghe.</p>
                    </div>
                </div>

                <div class="rules-header">
                    <svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="var(--accent-ink)" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/></svg>
                    <span>ĐỀ THI THỰC TẾ MẪU (ETS 2026 – TEST 1)</span>
                </div>
                <div class="overview-samples-grid">
                    <figure class="overview-sample-card">
                        <figcaption>Hướng dẫn &amp; dạng câu hỏi thường (Câu 32–34, 38–40)</figcaption>
                        <div class="overview-sample-img-wrap">
                            <img src="data/graphics/overview_p3_sample_ets26.png" alt="Hướng dẫn &amp; dạng câu hỏi thường (Câu 32–34, 38–40)" loading="lazy">
                        </div>
                    </figure>
                    <figure class="overview-sample-card">
                        <figcaption>Dạng câu hỏi kết hợp bảng biểu / hình ảnh (Câu 62–64)</figcaption>
                        <div class="overview-sample-img-wrap">
                            <img src="data/graphics/overview_p3_graphic_ets26.png" alt="Dạng câu hỏi kết hợp bảng biểu / hình ảnh (Câu 62–64)" loading="lazy">
                        </div>
                    </figure>
                </div>
            `;
            return;
        }
        
        const docContainer = document.createElement("div");
        docContainer.className = "theory-document";
        docContainer.style.background = "var(--bg-card)";
        docContainer.style.border = "1px solid var(--border)";
        docContainer.style.padding = "35px 40px";
        docContainer.style.color = "var(--text-main)";
        docContainer.style.lineHeight = "1.75";
        docContainer.style.textAlign = "left";
        
        // Shared helper for robust theory line cleaning and auto-splitting of glued bullets/questions
        function cleanAndSplitTheoryLines(rawLines) {
            const lines = [];
            if (!rawLines || !Array.isArray(rawLines)) return lines;

            rawLines.forEach(l => {
                let text = (l || "").trim();
                if (!text) return;

                // 1. Glued header + subheader
                const mergedHeader = text.match(/^(<strong><span[^>]*>[^<]+<\/span><\/strong>)(<strong><span[^>]*>[^<]+<\/span><\/strong>)$/i);
                if (mergedHeader) {
                    lines.push(mergedHeader[1]);
                    lines.push(mergedHeader[2]);
                    return;
                }

                // 2. Glued note from question
                const gluedNote = text.match(/^(.*?)(?:(?<=\S)\s+|(?:<br\s*\/?>)+)((?:💡\s*|⚠️\s*)?<strong>\s*(?:Chú ý|Lưu ý|CHÚ Ý|LƯU Ý).*)$/i);
                if (gluedNote) {
                    const prefixText = gluedNote[1].replace(/<[^>]*>/g, '').replace(/^[💡⚠️•o◦\-\*\s]+/u, '').trim();
                    if (prefixText.length > 0) {
                        cleanAndSplitTheoryLines([gluedNote[1]]).forEach(x => lines.push(x));
                        lines.push(gluedNote[2]);
                        return;
                    }
                }

                // 3. Normalize tabs
                text = text.replace(/\\t|\t/g, " ");

                // 4. Split multiple questions/bullets in one string (?o, </em>o, etc.)
                let normalized = text
                    .replace(/\?\s*(?:o|•|◦)\s+(?=[A-ZÀ-Ỹ<])/g, "?\n---SPLIT---\n• ")
                    .replace(/<\/em>\s*(?:o|•|◦)\s*<em>/gi, "</em>\n---SPLIT---\n• <em>")
                    .replace(/<\/em>\s*(?:o|•|◦)\s+(?=[A-ZÀ-Ỹ<])/gi, "</em>\n---SPLIT---\n• ")
                    .replace(/([a-zà-ỹ0-9\.\!\>])\s+o\s+([A-ZÀ-Ỹ])/g, "$1\n---SPLIT---\n• $2");

                if (normalized.includes("\n---SPLIT---\n")) {
                    let openContext = "";
                    normalized.split("\n---SPLIT---\n").forEach(part => {
                        let p = part.trim();
                        if (!p) return;
                        
                        if (openContext && !p.startsWith("<")) {
                            p = openContext + p;
                        }
                        
                        const openTags = [];
                        const tagRegex = /<\/?([a-z0-9]+)(?:\s+[^>]*)?>/gi;
                        let m;
                        while ((m = tagRegex.exec(p)) !== null) {
                            const fullTag = m[0];
                            const tagName = m[1].toLowerCase();
                            if (fullTag.startsWith("</")) {
                                if (openTags.length > 0 && openTags[openTags.length - 1].name === tagName) {
                                    openTags.pop();
                                }
                            } else if (!fullTag.endsWith("/>") && !["br", "hr", "img", "input"].includes(tagName)) {
                                openTags.push({ name: tagName, fullTag: fullTag });
                            }
                        }
                        
                        openContext = openTags.map(t => t.fullTag).join("");
                        
                        for (let i = openTags.length - 1; i >= 0; i--) {
                            p += "</" + openTags[i].name + ">";
                        }

                        if (!/^(?:•|o|◦|-)\s+/i.test(p) && !p.startsWith("<h") && !p.startsWith("<div") && !p.startsWith("<strong>")) {
                            p = "• " + p;
                        }
                        lines.push(p);
                    });
                    return;
                }

                lines.push(text);
            });

            return lines;
        }

        let docHtml = "";
        
        section.theory.forEach((slide, sIdx) => {
            const rawLines = slide.text;
            if (!rawLines || rawLines.length === 0) return;
            
            const lines = cleanAndSplitTheoryLines(rawLines);
            
            lines.forEach((line, lIdx) => {
                let cleanLine = line.trim();
                if (!cleanLine) return;
                
                cleanLine = cleanLine.replace(/\\t|\t/g, "").trim();
                const rawText = cleanLine.replace(/<[^>]*>/g, "").trim();

                // 1. Callout / Note / Tip check
                const isCallout = /^(?:💡|⚠️|LƯU Ý|Lưu ý|CHÚ Ý|Chú ý|Ghi nhớ)/i.test(rawText) ||
                    /^<strong>\s*(?:LƯU Ý|Lưu ý|CHÚ Ý|Chú ý|Ghi nhớ)/i.test(cleanLine) ||
                    cleanLine.includes("<strong>Chú ý:") || cleanLine.includes("<strong>Lưu ý:");

                if (isCallout) {
                    const bodyContent = cleanLine.replace(/^(?:💡|⚠️)\s*/u, "").trim();
                    if (!bodyContent.replace(/<[^>]*>/g, "").trim()) return;

                    let icon = "💡";
                    if (/^⚠️/u.test(rawText)) {
                        icon = "⚠️";
                    } else if (/^💡/u.test(rawText)) {
                        icon = "💡";
                    } else if (/^(?:CHÚ Ý|Chú ý)/i.test(rawText) || cleanLine.includes("Chú ý")) {
                        icon = "⚠️";
                    }
                    docHtml += `
                        <div class="theory-callout-card">
                            <span class="callout-icon">${icon}</span>
                            <div class="callout-body">${bodyContent}</div>
                        </div>
                    `;
                    return;
                }

                // 2. Main Header check (e.g. "5. CÂU HỎI LÝ DO/NGUYÊN NHÂN")
                const isMainHeader = (sIdx === 0 && lIdx === 0) || 
                    (/^\d+\.\s+CÂU HỎI/i.test(rawText) || /^[IVXLCDM]+\.\s+/i.test(rawText) || 
                    (rawText.toUpperCase() === rawText && rawText.length > 5 && rawText.length < 80 && !rawText.includes("LƯU Ý") && !rawText.includes("CHÚ Ý") && !rawText.includes("CÁCH LÀM")));

                if (isMainHeader) {
                    if (sIdx > 0 || lIdx > 0) {
                        docHtml += `<hr style="border: none; border-top: 1px solid var(--border); margin: 40px 0 30px 0;">`;
                    }
                    docHtml += `
                        <h3 class="theory-main-header">
                            ${cleanLine}
                        </h3>
                    `;
                    return;
                }

                // 3. Bullet list check
                const htmlBulletRegex = /^((?:<[^>]+>\s*)*)(•|o|-|\*|◦)\s+/i;
                const bulletMatch = cleanLine.match(htmlBulletRegex);
                if (bulletMatch) {
                    const bulletChar = bulletMatch[2];
                    const cleanedHtml = cleanLine.replace(htmlBulletRegex, "$1").trim();
                    const isExample = bulletChar === "o" || bulletChar === "-";
                    const bulletClass = isExample ? "theory-bullet example-bullet" : "theory-bullet main-bullet";
                    
                    docHtml += `
                        <div class="${bulletClass}">
                            <span>${cleanedHtml}</span>
                        </div>
                    `;
                    return;
                }

                // 4. Sub-header check
                const isSubHeader = ((cleanLine.startsWith("<strong>") && cleanLine.endsWith("</strong>")) || 
                    /^\d+(\.\d+)*\./.test(rawText) || 
                    /^(Một số|Dấu hiệu|Các dạng|Cách làm|Chiến thuật|Nhận biết|Thông tin)/i.test(rawText)) && rawText.length < 130;

                if (isSubHeader) {
                    docHtml += `
                        <h4 class="theory-sub-header">
                            ${cleanLine}
                        </h4>
                    `;
                    return;
                }

                // Custom block element check (e.g. styled cards, tables)
                if (cleanLine.startsWith("<div") || cleanLine.startsWith("<table")) {
                    docHtml += cleanLine;
                    return;
                }

                // 5. Default paragraph
                docHtml += `
                    <p class="theory-para">
                        ${cleanLine}
                    </p>
                `;
            });
        });
        
        docContainer.innerHTML = docHtml;
        theoryContentArea.appendChild(docContainer);
    }
     
    window.switchPart03Tab = function(tabName) {
        state.part03ActiveTab = tabName;
        renderPanelTab(tabName);
    };

    // B. VOCABULARY
    function renderVocabulary(section) {
        vocabularyContentArea.innerHTML = "";
        
        if (!section.vocabulary || section.vocabulary.length === 0) {
            vocabularyContentArea.innerHTML = "<p style='color: var(--text-muted); font-weight: 700; padding: 20px;'>Không có từ vựng cho phần này.</p>";
            return;
        }

        // Invitation Banner leading to Tra Bai Tu Vung for THIS specific question type
        const cleanSectionTitle = (section.title || "dạng bài này").replace(/<[^>]+>/g, '').trim();
        const trabaiBanner = document.createElement("div");
        trabaiBanner.style.cssText = "background: linear-gradient(135deg, #eff6ff 0%, #f0fdf4 100%); border: 1.5px solid #bfdbfe; border-radius: 14px; padding: 16px 20px; margin-bottom: 24px; display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 14px; box-shadow: 0 2px 10px rgba(0,0,0,0.03);";
        trabaiBanner.innerHTML = `
            <div style="display: flex; align-items: center; gap: 12px;">
                <span style="font-size: 2rem;">🎯</span>
                <div>
                    <h4 style="margin: 0; font-size: 1.15rem; font-weight: 800; color: #1e3a8a;">TRẢ BÀI TỪ VỰNG: ${cleanSectionTitle.toUpperCase()}</h4>
                    <p style="margin: 4px 0 0 0; color: #475569; font-size: 0.92rem;">Lật thẻ flashcard 3D, làm trắc nghiệm phản xạ, nghe gõ chữ chính tả (Dictation) riêng cho dạng câu hỏi này.</p>
                </div>
            </div>
            <button type="button" onclick="window.switchPart03Tab('trabai')" style="background: linear-gradient(135deg, var(--accent-strong), #2d6f62); color: white; border: none; padding: 10px 22px; border-radius: 10px; font-weight: 800; font-size: 0.95rem; cursor: pointer; display: inline-flex; align-items: center; gap: 6px; box-shadow: 0 4px 12px rgba(37,99,235,0.25);">
                <span>🚀 VÀO TRẢ BÀI DẠNG NÀY</span>
            </button>
        `;
        vocabularyContentArea.appendChild(trabaiBanner);
        
        section.vocabulary.forEach((slide, sIdx) => {
            const card = document.createElement("div");
            card.className = "vocabulary-card";
            
            // Clean title & subtitle
            const rawTitle = slide.text[0] || "Từ Vựng Chủ Đề";
            const cleanTitle = rawTitle.replace(/<[^>]+>/g, "").trim();
            const rawSub = slide.text.length > 1 ? slide.text[1] : "";
            const cleanSub = rawSub.replace(/<[^>]+>/g, "").replace(/^[•◦\-\*]\s*|^o\s+/i, "").trim();
            const bullets = slide.text.slice(2);
            
            let badgeText = slide.slide_index >= 1000 ? `Chủ đề ${sIdx + 1}` : `Slide ${slide.slide_index}`;
            
            let bulletsHtml = "";
            bullets.forEach(b => {
                let plain = b.replace(/<[^>]+>/g, "").replace(/^[•◦\-\*]\s*|^o\s+/i, "").trim();
                if (!plain) return;
                
                // Parse bullet
                const colonIdx = plain.lastIndexOf(":");
                let meaning = "";
                let head = plain;
                if (colonIdx !== -1) {
                    meaning = plain.substring(colonIdx + 1).trim();
                    head = plain.substring(0, colonIdx).trim();
                }
                
                let pos = "";
                const posMatch = head.match(/\(([^)]+)\)$/);
                if (posMatch) {
                    pos = posMatch[1].trim();
                    head = head.substring(0, posMatch.index).trim();
                }
                
                let ipa = "";
                let term = head;

                // Priority 1: Check if term was explicitly tagged with <span...> (e.g. green highlight)
                const spanTermMatch = b.match(/<span[^>]*>(.*?)<\/span>/i);
                if (spanTermMatch) {
                    const spanTerm = spanTermMatch[1].replace(/<[^>]+>/g, "").trim();
                    if (spanTerm && head.startsWith(spanTerm)) {
                        term = spanTerm;
                        const restAfterTerm = head.substring(spanTerm.length).trim();
                        if (restAfterTerm.startsWith("/")) {
                            ipa = restAfterTerm;
                        }
                    }
                }

                // Priority 2: Fallback regex matching IPA at the end of head
                if (!ipa) {
                    const ipaMatch = head.match(/(\/[^\s\/][^\/]*\/(?:\s*[-/,\u2022]?\s*\/?\s*\/[^\s\/][^\/]*\/)?)\s*$/);
                    if (ipaMatch) {
                        ipa = ipaMatch[1].trim();
                        term = head.substring(0, ipaMatch.index).trim();
                    }
                }
                
                const spokenTerm = term.replace(/\s*\/\s*/g, ", ").trim().replace(/"/g, "&quot;");
                
                bulletsHtml += `
                    <div class="vocab-row">
                        <span class="vocab-row-term">${term}</span>
                        ${ipa ? `<span class="vocab-row-ipa">${ipa}</span>` : ""}
                        ${pos ? `<span class="vocab-row-pos">(${pos})</span>` : ""}
                        <span class="vocab-row-sound" onclick="playTTS('${spokenTerm}', event)" title="Phát âm từ này">🔊</span>
                        ${meaning ? `<span class="vocab-row-colon">:</span><span class="vocab-row-meaning">${meaning}</span>` : ""}
                    </div>
                `;
            });
            
            let subtitleHtml = "";
            if (cleanSub) {
                subtitleHtml = `
                    <div class="vocab-card-subtitle-badge">
                        <span>🎯</span> ${cleanSub}
                    </div>
                `;
            }
            
            card.innerHTML = `
                <div class="vocabulary-card-header">
                    <span class="vocabulary-card-title">${cleanTitle}</span>
                    <span class="slide-num-tag">${badgeText}</span>
                </div>
                ${subtitleHtml}
                <div class="vocabulary-items-container">
                    ${bulletsHtml || `<p style='color: var(--text-muted);'>${cleanTitle}</p>`}
                </div>
            `;
            
            vocabularyContentArea.appendChild(card);
        });
    }

    /* =============================================================
       PART 03 - TRẢ BÀI TỪ VỰNG TƯƠNG TÁC (FLASHCARD, QUIZ, DICTATION, LIST)
       Đi theo từng Dạng câu hỏi (Per Question Type)
       ============================================================= */

    function getTraBaiP3FilteredItems() {
        const allData = window.part03TraBaiData || [];
        const secId = (window.traBaiP3State && window.traBaiP3State.currentSectionId) 
            ? window.traBaiP3State.currentSectionId 
            : state.part03ActiveSection;
        return allData.filter(item => item.sectionId === secId);
    }

    function saveTraBaiP3Learned() {
        if (!window.traBaiP3State) return;
        try {
            localStorage.setItem("p3_trabai_learned_ids", JSON.stringify(Array.from(window.traBaiP3State.learnedIds)));
        } catch (e) {
            console.error("Error saving p3 learned ids:", e);
        }
    }

    function renderTraBaiP3(section) {
        const container = document.getElementById("trabai-content-area-p3");
        if (!container) return;

        const currentSectionId = (section && section.id) ? section.id : state.part03ActiveSection;
        const allData = window.part03TraBaiData || [];
        const currentItems = allData.filter(item => item.sectionId === currentSectionId);

        if (currentItems.length === 0) {
            container.innerHTML = `
                <div style="background: #ffffff; border: 1.5px solid #e2e8f0; border-radius: 16px; padding: 40px; text-align: center; margin: 20px auto; max-width: 600px;">
                    <span style="font-size: 2.5rem;">📚</span>
                    <h3 style="margin-top: 12px; color: #1e293b;">Chưa có dữ liệu từ vựng cho dạng bài này</h3>
                    <p style="color: #64748b; font-size: 0.95rem;">Hệ thống đang được cập nhật thêm từ vựng cho dạng câu hỏi này.</p>
                </div>
            `;
            return;
        }

        // Initialize state or re-scope if question type changed
        if (!window.traBaiP3State) {
            let savedLearned = [];
            try {
                savedLearned = JSON.parse(localStorage.getItem("p3_trabai_learned_ids") || "[]");
            } catch (e) { savedLearned = []; }

            window.traBaiP3State = {
                currentSectionId: currentSectionId,
                mode: 'flashcard',
                cardIndex: 0,
                isFlipped: false,
                learnedIds: new Set(savedLearned),
                // Quiz state
                quizBatch: 'all',
                quizQuestions: [],
                quizIndex: 0,
                quizAnswered: false,
                quizScore: 0,
                quizFinished: false,
                quizReview: [],
                // True/False state
                tfBatch: 'all',
                tfQuestions: [],
                tfIndex: 0,
                tfScore: 0,
                tfAnswered: false,
                tfFinished: false,
                tfReview: [],
                // Dictation state
                dictBatch: 'all',
                dictQuestions: [],
                dictIndex: 0,
                dictScore: 0,
                dictAnswered: false,
                dictFinished: false,
                dictReview: [],
                dictAutoPlay: true,
                // List state
                searchQuery: '',
                categoryFilter: 'all',
                statusFilter: 'all'
            };
        } else if (window.traBaiP3State.currentSectionId !== currentSectionId) {
            window.traBaiP3State.currentSectionId = currentSectionId;
            window.traBaiP3State.cardIndex = 0;
            window.traBaiP3State.isFlipped = false;
            window.traBaiP3State.quizQuestions = [];
            window.traBaiP3State.quizFinished = false;
            window.traBaiP3State.tfQuestions = [];
            window.traBaiP3State.tfFinished = false;
            window.traBaiP3State.dictQuestions = [];
            window.traBaiP3State.dictFinished = false;
            window.traBaiP3State.searchQuery = '';
            window.traBaiP3State.categoryFilter = 'all';
            window.traBaiP3State.statusFilter = 'all';
        }

        // Attach Part 3 global keydown listener once
        if (!window.tb3KeyHandlerAttached) {
            window.tb3KeyHandlerAttached = true;
            document.addEventListener("keydown", (e) => {
                const viewP3 = document.getElementById("view-part3");
                if (!viewP3 || !viewP3.classList.contains("active")) return;
                if (state.part03ActiveTab !== "trabai") return;
                if (!window.traBaiP3State) return;
                const mode = window.traBaiP3State.mode;

                // Flashcard shortcuts
                if (mode === "flashcard" && !["INPUT", "TEXTAREA", "SELECT"].includes(document.activeElement.tagName)) {
                    if (e.code === "Space") {
                        e.preventDefault();
                        window.tb3FlipCard();
                    } else if (e.key === "ArrowLeft") {
                        e.preventDefault();
                        window.tb3PrevCard();
                    } else if (e.key === "ArrowRight") {
                        e.preventDefault();
                        window.tb3NextCard();
                    } else if (e.key === "1") {
                        window.tb3MarkCard(false);
                    } else if (e.key === "2") {
                        window.tb3MarkCard(true);
                    }
                }

                // Quiz shortcuts
                if (mode === "quiz" && !["INPUT", "TEXTAREA", "SELECT"].includes(document.activeElement.tagName)) {
                    const tbs = window.traBaiP3State;
                    if (tbs.quizAnswered) {
                        if (e.key === "Enter" || e.code === "Space") {
                            e.preventDefault();
                            window.tb3NextQuizQuestion();
                        }
                    } else if (tbs.quizQuestions && tbs.quizQuestions.length > 0) {
                        const key = e.key.toUpperCase();
                        let choiceIdx = -1;
                        if (['1', 'A'].includes(key)) choiceIdx = 0;
                        else if (['2', 'B'].includes(key)) choiceIdx = 1;
                        else if (['3', 'C'].includes(key)) choiceIdx = 2;
                        else if (['4', 'D'].includes(key)) choiceIdx = 3;

                        if (choiceIdx !== -1) {
                            const optBox = document.getElementById("tb3-quiz-options-box");
                            if (optBox) {
                                const btns = optBox.querySelectorAll(".tb-quiz-opt");
                                if (btns[choiceIdx]) btns[choiceIdx].click();
                            }
                        }
                    }
                }

                // True/False (Nghe chọn Đúng / Sai) shortcuts
                if (mode === "truefalse" && !["INPUT", "TEXTAREA", "SELECT"].includes(document.activeElement.tagName)) {
                    const tbs = window.traBaiP3State;
                    if (tbs.tfAnswered) {
                        if (e.key === "Enter" || e.code === "Space") {
                            e.preventDefault();
                            window.tb3NextTFQuestion();
                        }
                    } else if (tbs.tfQuestions && tbs.tfQuestions.length > 0) {
                        if (e.key === "1" || e.key === "ArrowLeft" || e.key.toLowerCase() === "t") {
                            e.preventDefault();
                            window.tb3AnswerTF(true);
                        } else if (e.key === "2" || e.key === "ArrowRight" || e.key.toLowerCase() === "f") {
                            e.preventDefault();
                            window.tb3AnswerTF(false);
                        } else if (e.code === "Space") {
                            e.preventDefault();
                            if (tbs.tfQuestions[tbs.tfIndex]) {
                                playTTS(tbs.tfQuestions[tbs.tfIndex].item.en);
                            }
                        }
                    }
                }

                // Dictation shortcuts
                if (mode === "dictation") {
                    const tbs = window.traBaiP3State;
                    if ((e.ctrlKey || e.altKey) && e.code === "Space") {
                        e.preventDefault();
                        if (tbs.dictQuestions && tbs.dictQuestions[tbs.dictIndex]) {
                            playTTS(tbs.dictQuestions[tbs.dictIndex].en);
                        }
                    }
                }
            });
        }

        const tbs = window.traBaiP3State;
        const totalItemsCount = currentItems.length;
        const learnedInScope = currentItems.filter(item => tbs.learnedIds.has(item.id)).length;
        const percentLearned = totalItemsCount > 0 ? Math.min(100, Math.round((learnedInScope / totalItemsCount) * 100)) : 0;

        let displaySectionTitle = (section && section.title) ? section.title : "DẠNG CÂU HỎI";
        displaySectionTitle = displaySectionTitle.replace(/<[^>]+>/g, "").trim();

        container.innerHTML = `
            <div class="tb-main-container">
                <!-- TOP HEADER CARD: FOCUSED EXCLUSIVELY ON CURRENT QUESTION TYPE -->
                <div class="tb-header-card">
                    <div style="display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 16px;">
                        <div>
                            <div style="display: flex; align-items: center; gap: 8px;">
                                <span style="font-size: 1.5rem;">🎯</span>
                                <h2 style="font-size: 1.45rem; font-weight: 800; color: var(--text-main); margin: 0;">
                                    TRẢ BÀI TỪ VỰNG: ${displaySectionTitle.toUpperCase()}
                                </h2>
                            </div>
                            <p style="color: #64748b; font-size: 0.95rem; margin-top: 6px; margin-bottom: 0;">
                                Đầy đủ <strong>${totalItemsCount} từ vựng cốt lõi</strong> của dạng bài này (tổng hợp từ: <em>Phần Từ Vựng, Câu Hỏi & 4 Phương Án và Transcript</em>).
                            </p>
                        </div>

                        <!-- Progress stat pill -->
                        <div style="background: #f0fdf4; border: 1.5px solid #86efac; border-radius: 12px; padding: 10px 18px; text-align: right; min-width: 180px;">
                            <div style="font-size: 0.8rem; font-weight: 700; color: #166534; text-transform: uppercase; letter-spacing: 0.05em;">TIẾN ĐỘ THUỘC TỪ</div>
                            <div style="font-size: 1.4rem; font-weight: 800; color: #15803d; line-height: 1.2;">
                                <span id="tb3-learned-count">${learnedInScope}</span> / <span id="tb3-total-count">${totalItemsCount}</span> <span id="tb3-percent-label" style="font-size: 0.95rem; font-weight: 700;">(${percentLearned}%)</span>
                            </div>
                            <div style="width: 100%; background: #dcfce7; height: 6px; border-radius: 4px; margin-top: 6px; overflow: hidden;">
                                <div id="tb3-progress-fill" style="width: ${percentLearned}%; height: 100%; background: linear-gradient(90deg, #22c55e, #16a34a); transition: width 0.3s ease;"></div>
                            </div>
                        </div>
                    </div>

                    <!-- Mode Switcher Nav (5 modes: Flashcard, Quiz, True/False, Dictation, List) -->
                    <div class="tb-modes-nav" style="max-width: 860px; margin-top: 18px;">
                        <button type="button" class="tb-mode-btn ${tbs.mode === 'flashcard' ? 'active' : ''}" onclick="window.tb3SetMode('flashcard')">
                            <span>🗂️</span> Lật thẻ Flashcard
                        </button>
                        <button type="button" class="tb-mode-btn ${tbs.mode === 'quiz' ? 'active' : ''}" onclick="window.tb3SetMode('quiz')">
                            <span>⚡</span> Trắc nghiệm (${totalItemsCount} câu)
                        </button>
                        <button type="button" class="tb-mode-btn ${tbs.mode === 'truefalse' ? 'active' : ''}" onclick="window.tb3SetMode('truefalse')">
                            <span>🎧</span> Nghe Đúng / Sai
                        </button>
                        <button type="button" class="tb-mode-btn ${tbs.mode === 'dictation' ? 'active' : ''}" onclick="window.tb3SetMode('dictation')">
                            <span>✍️</span> Nghe & Gõ chữ
                        </button>
                        <button type="button" class="tb-mode-btn ${tbs.mode === 'list' ? 'active' : ''}" onclick="window.tb3SetMode('list')">
                            <span>📋</span> Tra cứu (${totalItemsCount} từ)
                        </button>
                    </div>
                </div>

                <!-- MAIN WORKSPACE ACCORDING TO ACTIVE MODE -->
                <div id="tb3-active-workspace"></div>
            </div>
        `;

        window.tb3RenderActiveMode();
    }

    window.tb3UpdateHeaderProgress = function() {
        const tbs = window.traBaiP3State;
        if (!tbs) return;
        const items = getTraBaiP3FilteredItems();
        const total = items.length;
        const learned = items.filter(it => tbs.learnedIds.has(it.id)).length;
        const percent = total > 0 ? Math.min(100, Math.round((learned / total) * 100)) : 0;

        const learnedEl = document.getElementById("tb3-learned-count");
        const totalEl = document.getElementById("tb3-total-count");
        const percentEl = document.getElementById("tb3-percent-label");
        const fillEl = document.getElementById("tb3-progress-fill");

        if (learnedEl) learnedEl.textContent = learned;
        if (totalEl) totalEl.textContent = total;
        if (percentEl) percentEl.textContent = `(${percent}%)`;
        if (fillEl) fillEl.style.width = `${percent}%`;
    };

    window.tb3SetMode = function(mode) {
        if (!window.traBaiP3State) return;
        window.traBaiP3State.mode = mode;
        window.traBaiP3State.isFlipped = false;
        document.querySelectorAll(".tb-modes-nav .tb-mode-btn").forEach(btn => {
            btn.classList.remove("active");
        });
        if (typeof event !== "undefined" && event && event.currentTarget) {
            event.currentTarget.classList.add("active");
        }
        window.tb3RenderActiveMode();
    };

    window.tb3RenderActiveMode = function() {
        const workspace = document.getElementById("tb3-active-workspace");
        if (!workspace) return;
        const mode = window.traBaiP3State.mode;

        if (mode === "flashcard") {
            window.tb3RenderFlashcardView(workspace);
        } else if (mode === "quiz") {
            window.tb3RenderQuizView(workspace);
        } else if (mode === "truefalse") {
            window.tb3RenderTrueFalseView(workspace);
        } else if (mode === "dictation") {
            window.tb3RenderDictationView(workspace);
        } else if (mode === "list") {
            window.tb3RenderListView(workspace);
        }
    };

    // ================= FLASHCARD MODE =================
    window.tb3RenderFlashcardView = function(workspace) {
        const items = getTraBaiP3FilteredItems();
        if (items.length === 0) {
            workspace.innerHTML = `
                <div style="background: #ffffff; border: 1.5px solid #e2e8f0; border-radius: 16px; padding: 40px; text-align: center;">
                    <p style="color: #64748b;">Chưa có dữ liệu từ vựng cho dạng bài này.</p>
                </div>
            `;
            return;
        }

        const tbs = window.traBaiP3State;
        if (tbs.cardIndex >= items.length) tbs.cardIndex = 0;
        if (tbs.cardIndex < 0) tbs.cardIndex = items.length - 1;

        workspace.innerHTML = `
            <div style="display: flex; flex-direction: column; align-items: center; width: 100%;">
                <!-- 3D FLIP CARD CONTAINER -->
                <div id="tb3-card-wrapper" class="tb-card-wrapper" onclick="window.tb3FlipCard()">
                    <div id="tb3-active-card-inner" class="tb-card-inner ${tbs.isFlipped ? 'flipped' : ''}">
                        <!-- FRONT OF CARD -->
                        <div class="tb-card-front" id="tb3-card-front-content"></div>
                        <!-- BACK OF CARD -->
                        <div class="tb-card-back" id="tb3-card-back-content"></div>
                    </div>
                </div>

                <!-- ACTION BUTTONS: MARK LEARNED & NAVIGATION -->
                <div style="width: 100%; max-width: 660px; margin-top: 20px; display: flex; flex-direction: column; gap: 14px;">
                    <!-- Row 1: Learned Status Buttons -->
                    <div style="display: flex; justify-content: center; gap: 16px;">
                        <button type="button" class="tb-ctrl-btn tb-btn-unlearned" onclick="window.tb3MarkCard(false)" title="Chưa nhớ (Phím 1)">
                            <span>❌ Chưa nhớ (Phím 1)</span>
                        </button>
                        <button type="button" class="tb-ctrl-btn tb-btn-learned" onclick="window.tb3MarkCard(true)" title="Đã thuộc (Phím 2)">
                            <span>✔️ Đã thuộc (Phím 2)</span>
                        </button>
                    </div>

                    <!-- Row 2: Nav Controls -->
                    <div class="tb-controls-bar">
                        <button type="button" class="tb-ctrl-btn" onclick="window.tb3PrevCard()" title="Thẻ trước (Phím ←)">
                            <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="m15 18-6-6 6-6"/></svg>
                            Trước
                        </button>
                        
                        <div style="font-weight: 800; color: #475569; font-size: 1.05rem; padding: 6px 14px; background: #f8fafc; border-radius: 8px; border: 1px solid #e2e8f0;">
                            Thẻ <span id="tb3-card-curr-num">${tbs.cardIndex + 1}</span> / <span id="tb3-card-total-num">${items.length}</span>
                        </div>

                        <button type="button" class="tb-ctrl-btn" onclick="window.tb3NextCard()" title="Thẻ tiếp (Phím →)">
                            Tiếp
                            <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="m9 18 6-6 6 6"/></svg>
                        </button>

                        <button type="button" class="tb-ctrl-btn" onclick="window.tb3ShuffleCards()" title="Xáo trộn thứ tự các thẻ">
                            <span>🔀 Xáo trộn</span>
                        </button>
                    </div>

                    <!-- Keyboard navigation guide -->
                    <div style="text-align: center; color: #94a3b8; font-size: 0.85rem; margin-top: 4px;">
                        💡 <strong>Phím tắt:</strong> [← / →]: Chuyển thẻ &nbsp;•&nbsp; [Phím Cách / Click]: Lật thẻ &nbsp;•&nbsp; [Phím 1]: Chưa nhớ &nbsp;•&nbsp; [Phím 2]: Đã thuộc
                    </div>
                </div>
            </div>
        `;

        window.tb3UpdateCardContentOnly();
    };

    window.tb3UpdateCardContentOnly = function() {
        const items = getTraBaiP3FilteredItems();
        const tbs = window.traBaiP3State;
        if (!items || items.length === 0) return;
        if (tbs.cardIndex >= items.length) tbs.cardIndex = 0;
        const item = items[tbs.cardIndex];

        const frontEl = document.getElementById("tb3-card-front-content");
        const backEl = document.getElementById("tb3-card-back-content");
        const currNumEl = document.getElementById("tb3-card-curr-num");
        const totalNumEl = document.getElementById("tb3-card-total-num");
        if (currNumEl) currNumEl.textContent = tbs.cardIndex + 1;
        if (totalNumEl) totalNumEl.textContent = items.length;

        const isLearned = tbs.learnedIds.has(item.id);

        if (frontEl) {
            frontEl.innerHTML = `
                <!-- Top Header on Front -->
                <div style="width: 100%; display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 8px;">
                    <div style="display: flex; align-items: center; gap: 8px; flex-wrap: wrap;">
                        <span style="background: #eff6ff; color: var(--accent-ink); border: 1px solid #bfdbfe; padding: 4px 12px; border-radius: 20px; font-size: 0.82rem; font-weight: 800;">
                            ${item.sectionTitle || 'Part 03'}
                        </span>
                        <span style="background: #f1f5f9; color: #475569; border: 1px solid #cbd5e1; padding: 4px 10px; border-radius: 20px; font-size: 0.8rem; font-weight: 700;">
                            ${item.category}
                        </span>
                    </div>
                    ${isLearned ? `
                        <span style="background: #dcfce7; color: #15803d; border: 1px solid #86efac; padding: 4px 10px; border-radius: 20px; font-size: 0.8rem; font-weight: 800; display: inline-flex; align-items: center; gap: 4px;">
                            ✔️ Đã thuộc
                        </span>
                    ` : ''}
                </div>

                <!-- Center Content on Front -->
                <div style="display: flex; flex-direction: column; align-items: center; gap: 12px; margin: auto 0; text-align: center;">
                    <div style="font-size: ${item.en.length > 25 ? '1.8rem' : '2.3rem'}; font-weight: 800; color: #0284c7; line-height: 1.35; max-width: 540px;">
                        ${item.en}
                    </div>
                    <div style="display: flex; align-items: center; gap: 10px; flex-wrap: wrap; justify-content: center;">
                        ${item.ipa ? `<span style="font-family: 'Consolas', 'Courier New', monospace; font-size: 1.15rem; color: #64748b; font-weight: 600;">${item.ipa}</span>` : ''}
                        ${item.pos ? `<span style="font-style: italic; background: #e0f2fe; color: #0369a1; padding: 2px 8px; border-radius: 6px; font-size: 0.85rem; font-weight: 700;">(${item.pos})</span>` : ''}
                    </div>
                    <button type="button" onclick="event.stopPropagation(); playTTS('${item.en.replace(/'/g, "\'")}', event)" style="background: #f0f9ff; border: 1.5px solid #bae6fd; color: #0284c7; padding: 8px 20px; border-radius: 24px; font-size: 0.95rem; font-weight: 700; cursor: pointer; display: inline-flex; align-items: center; gap: 6px; box-shadow: 0 2px 6px rgba(2,132,199,0.1); transition: all 0.2s;" onmouseover="this.style.background='#e0f2fe'" onmouseout="this.style.background='#f0f9ff'">
                        <span>🔊</span> Nghe phát âm
                    </button>
                </div>

                <!-- Bottom Hint on Front -->
                <div style="font-size: 0.88rem; color: #94a3b8; display: flex; align-items: center; gap: 6px;">
                    <span>💡 Click vào thẻ hoặc bấm phím Cách để lật xem nghĩa tiếng Việt</span>
                </div>
            `;
        }

        if (backEl) {
            backEl.innerHTML = `
                <!-- Top Header on Back -->
                <div style="width: 100%; display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 8px;">
                    <span style="font-size: 0.85rem; font-weight: 800; text-transform: uppercase; letter-spacing: 0.06em; color: #166534;">
                        🇻🇳 NGHĨA TIẾNG VIỆT
                    </span>
                    <span style="font-size: 0.82rem; font-weight: 700; color: #15803d; background: #dcfce7; padding: 4px 12px; border-radius: 20px;">
                        ${item.category}
                    </span>
                </div>

                <!-- Center Content on Back -->
                <div style="display: flex; flex-direction: column; align-items: center; gap: 14px; margin: auto 0; text-align: center;">
                    <div style="font-size: ${item.vi.length > 30 ? '1.8rem' : '2.2rem'}; font-weight: 800; color: #15803d; line-height: 1.35; max-width: 540px;">
                        ${item.vi}
                    </div>
                    <div style="display: flex; align-items: center; gap: 8px; font-size: 1.25rem; font-weight: 600; color: #0369a1; flex-wrap: wrap; justify-content: center;">
                        <span>${item.en}</span>
                        ${item.ipa ? `<span style="font-family: monospace; font-size: 1.05rem; color: #64748b;">${item.ipa}</span>` : ''}
                        <span onclick="event.stopPropagation(); playTTS('${item.en.replace(/'/g, "\'")}', event)" style="cursor: pointer; opacity: 0.8; font-size: 1.15rem;" title="Nghe lại">🔊</span>
                    </div>
                </div>

                <!-- Bottom Hint on Back -->
                <div style="font-size: 0.88rem; color: #166534; display: flex; align-items: center; gap: 6px;">
                    <span>💡 Click vào thẻ để lật lại mặt tiếng Anh</span>
                </div>
            `;
        }
    };

    window.tb3FlipCard = function() {
        const tbs = window.traBaiP3State;
        if (!tbs) return;
        tbs.isFlipped = !tbs.isFlipped;
        const inner = document.getElementById("tb3-active-card-inner");
        if (inner) {
            if (tbs.isFlipped) inner.classList.add("flipped");
            else inner.classList.remove("flipped");
        }
    };

    window.tb3PrevCard = function() {
        const items = getTraBaiP3FilteredItems();
        if (items.length === 0) return;
        const tbs = window.traBaiP3State;
        tbs.isFlipped = false;
        const inner = document.getElementById("tb3-active-card-inner");
        if (inner) inner.classList.remove("flipped");
        tbs.cardIndex = (tbs.cardIndex - 1 + items.length) % items.length;
        window.tb3UpdateCardContentOnly();
    };

    window.tb3NextCard = function() {
        const items = getTraBaiP3FilteredItems();
        if (items.length === 0) return;
        const tbs = window.traBaiP3State;
        tbs.isFlipped = false;
        const inner = document.getElementById("tb3-active-card-inner");
        if (inner) inner.classList.remove("flipped");
        tbs.cardIndex = (tbs.cardIndex + 1) % items.length;
        window.tb3UpdateCardContentOnly();
    };

    window.tb3ShuffleCards = function() {
        const items = getTraBaiP3FilteredItems();
        if (items.length === 0) return;
        const tbs = window.traBaiP3State;
        tbs.cardIndex = Math.floor(Math.random() * items.length);
        tbs.isFlipped = false;
        const inner = document.getElementById("tb3-active-card-inner");
        if (inner) inner.classList.remove("flipped");
        window.tb3UpdateCardContentOnly();
    };

    window.tb3MarkCard = function(isLearned) {
        const items = getTraBaiP3FilteredItems();
        if (items.length === 0) return;
        const tbs = window.traBaiP3State;
        const item = items[tbs.cardIndex];
        if (!item) return;

        if (isLearned) {
            tbs.learnedIds.add(item.id);
        } else {
            tbs.learnedIds.delete(item.id);
        }
        saveTraBaiP3Learned();
        window.tb3UpdateHeaderProgress();
        window.tb3NextCard();
    };

    // ================= QUIZ MODE =================
    window.tb3RenderQuizView = function(workspace) {
        const tbs = window.traBaiP3State;
        const items = getTraBaiP3FilteredItems();

        if (tbs.quizFinished && tbs.quizQuestions.length > 0) {
            window.tb3RenderQuizResults(workspace);
            return;
        }

        if (!tbs.quizQuestions || tbs.quizQuestions.length === 0) {
            let batchChipsHtml = '';
            if (items.length > 50) {
                batchChipsHtml = `
                    <button type="button" class="tb-scope-chip ${(tbs.quizBatch || 'all') === 'all' ? 'active' : ''}" onclick="window.tb3SelectQuizBatch('all', this)">
                        🌟 Tất cả (${items.length} câu)
                    </button>
                    <button type="button" class="tb-scope-chip ${tbs.quizBatch === 'b1' ? 'active' : ''}" onclick="window.tb3SelectQuizBatch('b1', this)">
                        Chặng 1: Câu 1 - 25
                    </button>
                    <button type="button" class="tb-scope-chip ${tbs.quizBatch === 'b2' ? 'active' : ''}" onclick="window.tb3SelectQuizBatch('b2', this)">
                        Chặng 2: Câu 26 - 50
                    </button>
                    <button type="button" class="tb-scope-chip ${tbs.quizBatch === 'b3' ? 'active' : ''}" onclick="window.tb3SelectQuizBatch('b3', this)">
                        Chặng 3: Câu 51 - 100
                    </button>
                `;
            } else if (items.length > 20) {
                batchChipsHtml = `
                    <button type="button" class="tb-scope-chip ${(tbs.quizBatch || 'all') === 'all' ? 'active' : ''}" onclick="window.tb3SelectQuizBatch('all', this)">
                        🌟 Tất cả (${items.length} câu)
                    </button>
                    <button type="button" class="tb-scope-chip ${tbs.quizBatch === 'b1' ? 'active' : ''}" onclick="window.tb3SelectQuizBatch('b1', this)">
                        Đợt 10 câu
                    </button>
                    <button type="button" class="tb-scope-chip ${tbs.quizBatch === 'b2' ? 'active' : ''}" onclick="window.tb3SelectQuizBatch('b2', this)">
                        Đợt 20 câu
                    </button>
                `;
            } else {
                batchChipsHtml = `
                    <button type="button" class="tb-scope-chip active" onclick="window.tb3SelectQuizBatch('all', this)">
                        🌟 Tất cả (${items.length} câu)
                    </button>
                `;
            }

            const currentSec = state.part03Data ? state.part03Data.find(s => s.id === tbs.currentSectionId) : null;
            let sectionName = currentSec ? currentSec.title.replace(/<[^>]+>/g, '').trim() : "dạng câu hỏi này";

            workspace.innerHTML = `
                <div style="background: #ffffff; border: 1.5px solid #e2e8f0; border-radius: 18px; padding: 40px 30px; text-align: center; max-width: 700px; margin: 0 auto; box-shadow: 0 4px 20px rgba(0,0,0,0.04);">
                    <div style="font-size: 3.2rem; margin-bottom: 12px;">⚡</div>
                    <h3 style="font-size: 1.45rem; font-weight: 800; color: #0f172a; margin-bottom: 10px;">
                        TRẮC NGHIỆM PHẢN XẠ: ${sectionName.toUpperCase()}
                    </h3>
                    <p style="color: #64748b; font-size: 1.05rem; line-height: 1.6; max-width: 560px; margin: 0 auto 22px auto;">
                        Đọc nghĩa tiếng Việt ➔ Chọn từ vựng tiếng Anh tương ứng. Hệ thống chấm điểm tức thì, phát âm chuẩn và tự động theo dõi tiến độ của dạng bài.
                    </p>

                    <div style="display: flex; flex-direction: column; align-items: center; gap: 10px; margin-bottom: 24px;">
                        <div style="font-size: 0.9rem; font-weight: 700; color: #475569; text-transform: uppercase;">Chọn số lượng câu làm bài:</div>
                        <div style="display: flex; gap: 10px; justify-content: center; flex-wrap: wrap;">
                            ${batchChipsHtml}
                        </div>
                    </div>

                    <button type="button" onclick="window.tb3StartQuiz()" style="background: linear-gradient(135deg, var(--accent-strong), #2d6f62); color: white; border: none; padding: 14px 38px; border-radius: 12px; font-size: 1.15rem; font-weight: 800; cursor: pointer; box-shadow: 0 4px 16px rgba(37,99,235,0.3); transition: all 0.2s;" onmouseover="this.style.transform='scale(1.03)'" onmouseout="this.style.transform='scale(1)'">
                        🚀 BẮT ĐẦU TRẢ BÀI NGAY
                    </button>
                </div>
            `;
            return;
        }

        const qIndex = tbs.quizIndex;
        const q = tbs.quizQuestions[qIndex];
        if (!q) {
            tbs.quizFinished = true;
            window.tb3RenderQuizView(workspace);
            return;
        }

        const labels = ['A', 'B', 'C', 'D'];
        let optionsHtml = '';
        q.options.forEach((opt, idx) => {
            const letter = labels[idx];
            optionsHtml += `
                <button type="button" class="tb-quiz-opt" data-id="${opt.id}" onclick="window.tb3AnswerQuiz(${opt.id}, ${q.item.id}, this)">
                    <span class="tb-quiz-letter">${letter}</span>
                    <span style="flex: 1;">${opt.en}</span>
                    ${opt.pos ? `<span style="font-size: 0.8rem; color: #64748b; font-style: italic;">(${opt.pos})</span>` : ''}
                </button>
            `;
        });

        const progressPercent = Math.round(((qIndex + 1) / tbs.quizQuestions.length) * 100);

        workspace.innerHTML = `
            <div style="max-width: 720px; margin: 0 auto; display: flex; flex-direction: column; gap: 20px;">
                <!-- Quiz Progress Bar & Header -->
                <div style="background: #ffffff; border: 1.5px solid #e2e8f0; border-radius: 14px; padding: 16px 22px; display: flex; flex-direction: column; gap: 8px; box-shadow: 0 2px 8px rgba(0,0,0,0.03);">
                    <div style="display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 8px;">
                        <div style="display: flex; align-items: center; gap: 12px;">
                            <span style="font-weight: 800; color: var(--accent-ink); font-size: 1.15rem;">CÂU ${qIndex + 1} / ${tbs.quizQuestions.length}</span>
                            <span style="background: #f1f5f9; color: #64748b; padding: 3px 10px; border-radius: 20px; font-size: 0.82rem; font-weight: 700;">
                                ${q.item.category}
                            </span>
                        </div>
                        <div style="font-weight: 800; color: #16a34a; font-size: 1.1rem; display: flex; align-items: center; gap: 6px;">
                            <span>Điểm:</span> <span id="tb3-quiz-score-val" style="background: #dcfce7; padding: 2px 10px; border-radius: 8px;">${tbs.quizScore}</span>
                        </div>
                    </div>
                    <div style="width: 100%; background: #e2e8f0; height: 6px; border-radius: 4px; overflow: hidden;">
                        <div style="width: ${progressPercent}%; height: 100%; background: linear-gradient(90deg, var(--accent-strong), #5f9a8b); transition: width 0.3s ease;"></div>
                    </div>
                </div>

                <!-- Prompt Card -->
                <div style="background: #ffffff; border: 1.5px solid #e2e8f0; border-radius: 16px; padding: 30px; box-shadow: 0 4px 16px rgba(0,0,0,0.04); display: flex; flex-direction: column; align-items: center; text-align: center; gap: 12px;">
                    <div style="font-size: 0.88rem; font-weight: 700; color: #64748b; text-transform: uppercase; letter-spacing: 0.05em;">
                        Từ / Cụm từ tiếng Anh tương ứng với nghĩa:
                    </div>
                    <div style="font-size: 2.1rem; font-weight: 800; color: #0f172a; line-height: 1.35;">
                        "${q.item.vi}"
                    </div>
                    <div style="display: flex; align-items: center; gap: 8px; font-size: 0.88rem; color: #94a3b8;">
                        ${q.item.pos ? `<span>Từ loại: <em>${q.item.pos}</em></span> • ` : ''}
                        <span>${q.item.sectionTitle || 'Part 03'}</span>
                    </div>
                </div>

                <!-- 4 Options -->
                <div id="tb3-quiz-options-box" style="display: flex; flex-direction: column; gap: 12px;">
                    ${optionsHtml}
                </div>

                <!-- Evaluation & Next Button -->
                <div id="tb3-quiz-feedback-box" style="display: none; flex-direction: column; gap: 12px;">
                    <div id="tb3-quiz-result-banner" style="padding: 14px 20px; border-radius: 12px; font-weight: 700; font-size: 1.05rem; display: flex; align-items: center; justify-content: space-between;"></div>
                    <button type="button" id="tb3-quiz-next-btn" onclick="window.tb3NextQuizQuestion()" style="background: var(--accent-strong); color: white; border: none; padding: 14px 24px; border-radius: 12px; font-size: 1.05rem; font-weight: 800; cursor: pointer; display: flex; align-items: center; justify-content: center; gap: 8px; box-shadow: 0 4px 12px rgba(37,99,235,0.25);">
                        <span>${qIndex + 1 === tbs.quizQuestions.length ? 'XEM KẾT QUẢ' : 'CÂU TIẾP THEO (Enter)'}</span>
                        <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="m9 18 6-6 6 6"/></svg>
                    </button>
                </div>
            </div>
        `;
    };

    window.tb3SelectQuizBatch = function(batch, btnEl) {
        window.traBaiP3State.quizBatch = batch;
        const siblings = btnEl.parentElement.querySelectorAll(".tb-scope-chip");
        siblings.forEach(s => s.classList.remove("active"));
        btnEl.classList.add("active");
    };

    window.tb3StartQuiz = function(customItems = null) {
        const allData = window.part03TraBaiData || [];
        const tbs = window.traBaiP3State;
        const scopeItems = getTraBaiP3FilteredItems();
        let pool = customItems;
        if (!pool) {
            const batch = tbs.quizBatch || 'all';
            if (batch === 'b1') pool = scopeItems.slice(0, 25);
            else if (batch === 'b2') pool = scopeItems.slice(25, 50);
            else if (batch === 'b3') pool = scopeItems.slice(50, 100);
            else pool = scopeItems;
        }
        if (!pool || pool.length === 0) return;

        const shuffled = shuffleTraBaiArray(pool);

        const questions = shuffled.map(item => {
            let otherItems = scopeItems.filter(d => d.id !== item.id);
            if (otherItems.length < 3) {
                otherItems = allData.filter(d => d.id !== item.id);
            }
            const distractors = shuffleTraBaiArray(otherItems).slice(0, 3);
            const options = shuffleTraBaiArray([item, ...distractors]);
            return {
                item: item,
                options: options
            };
        });

        tbs.quizQuestions = questions;
        tbs.quizIndex = 0;
        tbs.quizScore = 0;
        tbs.quizAnswered = false;
        tbs.quizFinished = false;
        tbs.quizReview = [];

        window.tb3RenderQuizView(document.getElementById("tb3-active-workspace"));
    };

    window.tb3AnswerQuiz = function(chosenId, correctId, btnEl) {
        const tbs = window.traBaiP3State;
        if (tbs.quizAnswered) return;
        tbs.quizAnswered = true;

        const container = document.getElementById("tb3-quiz-options-box");
        if (!container) return;
        const optionsBtns = container.querySelectorAll(".tb-quiz-opt");
        const isCorrect = chosenId === correctId;
        const currentQ = tbs.quizQuestions[tbs.quizIndex];

        optionsBtns.forEach(btn => {
            btn.style.pointerEvents = 'none';
            const optId = parseInt(btn.getAttribute("data-id"));
            if (optId === correctId) {
                btn.classList.add("correct");
            } else if (optId === chosenId && !isCorrect) {
                btn.classList.add("incorrect");
            } else {
                btn.style.opacity = '0.5';
            }
        });

        if (isCorrect) {
            if (window.SoundEffects) window.SoundEffects.playCorrect();
            tbs.quizScore++;
            const scoreValEl = document.getElementById("tb3-quiz-score-val");
            if (scoreValEl) scoreValEl.textContent = tbs.quizScore;
            tbs.learnedIds.add(currentQ.item.id);
            saveTraBaiP3Learned();
            window.tb3UpdateHeaderProgress();
        } else {
            if (window.SoundEffects) window.SoundEffects.playWrong();
        }

        tbs.quizReview.push({
            q: currentQ,
            chosenId: chosenId,
            isCorrect: isCorrect
        });

        playTTS(currentQ.item.en);

        const feedbackBox = document.getElementById("tb3-quiz-feedback-box");
        const banner = document.getElementById("tb3-quiz-result-banner");
        if (feedbackBox && banner) {
            if (isCorrect) {
                banner.style.background = "#dcfce7";
                banner.style.color = "#15803d";
                banner.style.border = "1.5px solid #86efac";
                banner.innerHTML = `
                    <span>🎉 <strong>Chính xác!</strong> +1 điểm</span>
                    <button type="button" onclick="playTTS('${currentQ.item.en.replace(/'/g, "\'")}', event)" style="background: white; border: 1px solid #86efac; border-radius: 8px; padding: 4px 10px; cursor: pointer; color: #15803d; font-weight: 700; display: inline-flex; align-items: center; gap: 4px;">
                        🔊 Nghe lại
                    </button>
                `;
            } else {
                banner.style.background = "#fee2e2";
                banner.style.color = "#b91c1c";
                banner.style.border = "1.5px solid #fca5a5";
                banner.innerHTML = `
                    <span>❌ <strong>Chưa chính xác!</strong> Đáp án đúng: <em>${currentQ.item.en}</em></span>
                    <button type="button" onclick="playTTS('${currentQ.item.en.replace(/'/g, "\'")}', event)" style="background: white; border: 1px solid #fca5a5; border-radius: 8px; padding: 4px 10px; cursor: pointer; color: #b91c1c; font-weight: 700; display: inline-flex; align-items: center; gap: 4px;">
                        🔊 Nghe phát âm
                    </button>
                `;
            }
            feedbackBox.style.display = "flex";

            setTimeout(() => {
                const nextBtn = document.getElementById("tb3-quiz-next-btn");
                if (nextBtn) nextBtn.focus();
            }, 100);
        }
    };

    window.tb3NextQuizQuestion = function() {
        const tbs = window.traBaiP3State;
        tbs.quizAnswered = false;
        tbs.quizIndex++;
        if (tbs.quizIndex >= tbs.quizQuestions.length) {
            tbs.quizFinished = true;
        }
        window.tb3RenderQuizView(document.getElementById("tb3-active-workspace"));
    };

    window.tb3RenderQuizResults = function(workspace) {
        const tbs = window.traBaiP3State;
        const total = tbs.quizQuestions.length;
        const score = tbs.quizScore;
        const percent = total > 0 ? Math.round((score / total) * 100) : 0;

        let icon = "🏆";
        let message = "Xuất sắc! Bạn đã làm chủ hoàn hảo các từ vựng này!";
        let color = "#15803d";
        if (percent < 50) {
            icon = "💪";
            message = "Cần ôn tập thêm! Hãy dùng chế độ Flashcard hoặc Nghe gõ chữ để củng cố nhé!";
            color = "#dc2626";
        } else if (percent < 80) {
            icon = "👏";
            message = "Rất tốt! Bạn nắm khá vững từ vựng bài học!";
            color = "var(--accent-ink)";
        }

        const wrongQuestions = tbs.quizReview.filter(r => !r.isCorrect);

        let reviewListHtml = '';
        tbs.quizReview.forEach((r, idx) => {
            const correctOpt = r.q.item;
            const chosenOpt = r.q.options.find(o => o.id === r.chosenId);
            reviewListHtml += `
                <div style="background: #ffffff; border: 1.5px solid ${r.isCorrect ? '#86efac' : '#fca5a5'}; border-radius: 12px; padding: 14px 18px; display: flex; justify-content: space-between; align-items: center; gap: 12px; flex-wrap: wrap;">
                    <div style="display: flex; flex-direction: column; gap: 4px;">
                        <div style="font-weight: 700; color: #0f172a; font-size: 1.05rem;">
                            Câu ${idx + 1}: "${r.q.item.vi}"
                        </div>
                        <div style="font-size: 0.95rem; color: #166534; font-weight: 600; display: flex; align-items: center; gap: 6px;">
                            ✔ Đáp án đúng: <strong>${correctOpt.en}</strong>
                            ${correctOpt.ipa ? `<span style="font-family: monospace; font-size: 0.9rem; color: #64748b;">${correctOpt.ipa}</span>` : ''}
                        </div>
                        ${!r.isCorrect ? `
                            <div style="font-size: 0.9rem; color: #dc2626;">
                                ✖ Bạn đã chọn: ${chosenOpt ? chosenOpt.en : 'Không chọn'}
                            </div>
                        ` : ''}
                    </div>
                    <button type="button" onclick="playTTS('${correctOpt.en.replace(/'/g, "\'")}', event)" style="background: #f8fafc; border: 1px solid #cbd5e1; border-radius: 8px; padding: 6px 12px; font-weight: 700; color: #0284c7; cursor: pointer; display: inline-flex; align-items: center; gap: 4px;">
                        🔊 Nghe
                    </button>
                </div>
            `;
        });

        workspace.innerHTML = `
            <div style="max-width: 720px; margin: 0 auto; display: flex; flex-direction: column; gap: 24px;">
                <div style="background: #ffffff; border: 1.5px solid #e2e8f0; border-radius: 20px; padding: 36px 30px; text-align: center; box-shadow: 0 8px 30px rgba(0,0,0,0.06);">
                    <div style="font-size: 3.5rem; margin-bottom: 8px;">${icon}</div>
                    <h2 style="font-size: 1.8rem; font-weight: 800; color: #0f172a; margin-bottom: 8px;">KẾT QUẢ TRẢ BÀI TRẮC NGHIỆM</h2>
                    <div style="font-size: 2.8rem; font-weight: 900; color: ${color}; line-height: 1.2; margin-bottom: 8px;">
                        ${score} / ${total}
                    </div>
                    <div style="font-size: 1.15rem; font-weight: 700; color: #475569; margin-bottom: 12px;">
                        Độ chính xác: <strong>${percent}%</strong>
                    </div>
                    <p style="color: #64748b; font-size: 1.05rem; max-width: 480px; margin: 0 auto 24px auto;">
                        ${message}
                    </p>

                    <div style="display: flex; justify-content: center; gap: 14px; flex-wrap: wrap;">
                        <button type="button" onclick="window.tb3StartQuiz()" style="background: var(--accent-strong); color: white; border: none; padding: 12px 24px; border-radius: 10px; font-weight: 800; font-size: 0.98rem; cursor: pointer; display: inline-flex; align-items: center; gap: 8px;">
                            🔄 Làm lại đề mới
                        </button>
                        ${wrongQuestions.length > 0 ? `
                        <button type="button" onclick="window.tb3RetryWrongQuiz()" style="background: #fee2e2; color: #b91c1c; border: 1.5px solid #fca5a5; padding: 12px 22px; border-radius: 10px; font-weight: 800; font-size: 0.98rem; cursor: pointer; display: inline-flex; align-items: center; gap: 8px;">
                            🎯 Ôn lại ${wrongQuestions.length} câu làm sai
                        </button>
                        ` : ''}
                        <button type="button" onclick="window.tb3SetMode('dictation')" style="background: #0284c7; color: white; border: none; padding: 12px 22px; border-radius: 10px; font-weight: 800; font-size: 0.98rem; cursor: pointer;">
                            ✍️ Chuyển sang Nghe & Gõ chữ
                        </button>
                    </div>
                </div>

                <div style="display: flex; flex-direction: column; gap: 10px;">
                    <div style="font-size: 1.1rem; font-weight: 800; color: #334155; padding-left: 4px;">
                        CHI TIẾT BÀI LÀM:
                    </div>
                    ${reviewListHtml}
                </div>
            </div>
        `;
    };

    window.tb3RetryWrongQuiz = function() {
        const tbs = window.traBaiP3State;
        const wrongItems = tbs.quizReview.filter(r => !r.isCorrect).map(r => r.q.item);
        if (wrongItems.length > 0) {
            window.tb3StartQuiz(wrongItems);
        }
    };

    // ================= PART 03: TRUE / FALSE REFLEX MODE (NGHE ÂM THANH CHỌN ĐÚNG / SAI) =================
    window.tb3SelectTFBatch = function(batch, btnEl) {
        window.traBaiP3State.tfBatch = batch;
        const siblings = btnEl.parentElement.querySelectorAll(".tb-scope-chip");
        siblings.forEach(s => s.classList.remove("active"));
        btnEl.classList.add("active");
    };

    window.tb3StartTrueFalse = function(customItems = null) {
        const tbs = window.traBaiP3State;
        const scopeItems = getTraBaiP3FilteredItems();
        let pool = customItems;
        if (!pool) {
            const batch = tbs.tfBatch || 'all';
            if (batch === 'b1') pool = scopeItems.slice(0, 10);
            else if (batch === 'b2') pool = scopeItems.slice(0, 20);
            else if (batch === 'b3') pool = scopeItems.slice(0, 30);
            else pool = scopeItems;
        }
        if (!pool || pool.length === 0) return;

        const allItems = window.part03TraBaiData || scopeItems;
        const shuffled = shuffleTraBaiArray([...pool]);
        const questions = [];

        shuffled.forEach(item => {
            // 50% probability match vs mismatch
            const isMatch = Math.random() >= 0.5;
            let displayedVi = item.vi;
            if (!isMatch && allItems.length > 1) {
                const distractors = allItems.filter(d => d.vi !== item.vi);
                if (distractors.length > 0) {
                    const pick = distractors[Math.floor(Math.random() * distractors.length)];
                    displayedVi = pick.vi;
                }
            }
            questions.push({
                item: item,
                displayedVi: displayedVi,
                isMatch: (displayedVi === item.vi)
            });
        });

        tbs.tfQuestions = questions;
        tbs.tfIndex = 0;
        tbs.tfScore = 0;
        tbs.tfAnswered = false;
        tbs.tfFinished = false;
        tbs.tfReview = [];

        window.tb3RenderTrueFalseView(document.getElementById("tb3-active-workspace"));
    };

    window.tb3RenderTrueFalseView = function(workspace) {
        const tbs = window.traBaiP3State;
        const items = getTraBaiP3FilteredItems();

        if (tbs.tfFinished && tbs.tfQuestions.length > 0) {
            window.tb3RenderTFResults(workspace);
            return;
        }

        // Show intro screen if no questions loaded yet
        if (!tbs.tfQuestions || tbs.tfQuestions.length === 0) {
            let batchChipsHtml = '';
            if (items.length > 20) {
                batchChipsHtml = `
                    <button type="button" class="tb-scope-chip ${tbs.tfBatch === 'all' ? 'active' : ''}" onclick="window.tb3SelectTFBatch('all', this)">
                        🌟 Tất cả (${items.length} từ)
                    </button>
                    <button type="button" class="tb-scope-chip ${tbs.tfBatch === 'b1' ? 'active' : ''}" onclick="window.tb3SelectTFBatch('b1', this)">
                        Đợt 10 từ
                    </button>
                    <button type="button" class="tb-scope-chip ${tbs.tfBatch === 'b2' ? 'active' : ''}" onclick="window.tb3SelectTFBatch('b2', this)">
                        Đợt 20 từ
                    </button>
                `;
            } else {
                batchChipsHtml = `
                    <button type="button" class="tb-scope-chip active" onclick="window.tb3SelectTFBatch('all', this)">
                        🌟 Tất cả (${items.length} từ)
                    </button>
                `;
            }

            const currentSec = state.part03Data ? state.part03Data.find(s => s.id === tbs.currentSectionId) : null;
            let sectionName = currentSec ? currentSec.title.replace(/<[^>]+>/g, '').trim() : "dạng câu hỏi này";

            workspace.innerHTML = `
                <div style="background: #ffffff; border: 1.5px solid #e2e8f0; border-radius: 18px; padding: 40px 30px; text-align: center; max-width: 700px; margin: 0 auto; box-shadow: 0 4px 20px rgba(0,0,0,0.04);">
                    <div style="font-size: 3.2rem; margin-bottom: 12px;">🎧</div>
                    <h3 style="font-size: 1.45rem; font-weight: 800; color: #0f172a; margin-bottom: 10px;">
                        NGHE ÂM THANH CHỌN ĐÚNG / SAI: ${sectionName.toUpperCase()}
                    </h3>
                    <p style="color: #64748b; font-size: 1.05rem; line-height: 1.6; max-width: 560px; margin: 0 auto 22px auto;">
                        Lắng nghe phát âm chuẩn của từ vựng tiếng Anh ➔ Đối chiếu nhanh với nghĩa tiếng Việt hiển thị trên màn hình ➔ Chọn <strong>ĐÚNG</strong> hoặc <strong>SAI</strong>. Luyện phản xạ tai nghe cực kỳ hiệu quả!
                    </p>

                    <div style="display: flex; flex-direction: column; align-items: center; gap: 10px; margin-bottom: 24px;">
                        <div style="font-size: 0.9rem; font-weight: 700; color: #475569; text-transform: uppercase;">Chọn số lượng từ làm bài:</div>
                        <div style="display: flex; gap: 10px; justify-content: center; flex-wrap: wrap;">
                            ${batchChipsHtml}
                        </div>
                    </div>

                    <button type="button" onclick="window.tb3StartTrueFalse()" style="background: linear-gradient(135deg, #10b981, #059669); color: white; border: none; padding: 14px 38px; border-radius: 12px; font-size: 1.15rem; font-weight: 800; cursor: pointer; box-shadow: 0 4px 16px rgba(16,185,129,0.3); transition: all 0.2s;" onmouseover="this.style.transform='scale(1.03)'" onmouseout="this.style.transform='scale(1)'">
                        🚀 BẮT ĐẦU NGHE PHẢN XẠ
                    </button>
                </div>
            `;
            return;
        }

        const qIndex = tbs.tfIndex;
        const q = tbs.tfQuestions[qIndex];
        if (!q) {
            tbs.tfFinished = true;
            window.tb3RenderTrueFalseView(workspace);
            return;
        }

        // Auto-play audio on question load
        setTimeout(() => {
            if (!tbs.tfAnswered && tbs.tfQuestions[tbs.tfIndex] === q) {
                playTTS(q.item.en);
            }
        }, 180);

        const totalQ = tbs.tfQuestions.length;
        const progressPct = Math.round(((qIndex + 1) / totalQ) * 100);

        workspace.innerHTML = `
            <div style="max-width: 700px; margin: 0 auto; display: flex; flex-direction: column; gap: 20px;">
                <!-- Top Progress Bar -->
                <div style="display: flex; justify-content: space-between; align-items: center; padding: 0 4px;">
                    <div style="font-weight: 800; color: #475569; font-size: 0.95rem; letter-spacing: 0.05em;">
                        CÂU ${qIndex + 1} / ${totalQ}
                    </div>
                    <div style="font-weight: 800; color: #15803d; font-size: 0.95rem; background: #dcfce7; padding: 4px 12px; border-radius: 20px;">
                        🎯 ĐIỂM: <span id="tb3-tf-score-val">${tbs.tfScore}</span>
                    </div>
                </div>
                <div style="width: 100%; background: #e2e8f0; height: 8px; border-radius: 4px; overflow: hidden;">
                    <div style="width: ${progressPct}%; height: 100%; background: linear-gradient(90deg, #10b981, #059669); transition: width 0.3s ease;"></div>
                </div>

                <!-- True / False Card -->
                <div class="tb-tf-card" id="tb3-tf-card">
                    <div style="font-size: 0.85rem; font-weight: 800; color: #0284c7; text-transform: uppercase; letter-spacing: 0.08em; margin-bottom: 12px;">
                        🎧 NGHE ÂM THANH & KIỂM TRA NGHĨA
                    </div>

                    <!-- Audio Replay Button -->
                    <button type="button" class="tb-tf-audio-btn" onclick="playTTS('${q.item.en.replace(/'/g, "\'")}', event)">
                        <span style="font-size: 1.4rem;">🔊</span>
                        <span>BẤM ĐỂ NGHE PHÁT ÂM (Phím Space)</span>
                    </button>

                    <div style="font-size: 0.95rem; font-weight: 700; color: #64748b; margin-top: 24px; text-transform: uppercase; letter-spacing: 0.04em;">
                        Từ bạn vừa nghe có nghĩa tiếng Việt là:
                    </div>

                    <!-- Displayed Meaning -->
                    <div class="tb-tf-meaning-box">
                        "${q.displayedVi}"
                    </div>

                    <div style="font-size: 0.92rem; color: #64748b; font-style: italic; margin-bottom: 10px;">
                        Nghĩa trên là <strong>ĐÚNG</strong> hay <strong>SAI</strong> so với từ bạn vừa nghe?
                    </div>

                    <!-- Action Buttons -->
                    <div class="tb-tf-actions" id="tb3-tf-actions-box">
                        <button type="button" class="tb-tf-btn tb-tf-btn-true" onclick="window.tb3AnswerTF(true)">
                            <span style="font-size: 2rem;">✔️</span>
                            <div>
                                <div style="font-size: 1.25rem; font-weight: 800;">ĐÚNG (TRUE)</div>
                                <div style="font-size: 0.85rem; opacity: 0.85;">Phím 1 hoặc ←</div>
                            </div>
                        </button>
                        <button type="button" class="tb-tf-btn tb-tf-btn-false" onclick="window.tb3AnswerTF(false)">
                            <span style="font-size: 2rem;">❌</span>
                            <div>
                                <div style="font-size: 1.25rem; font-weight: 800;">SAI (FALSE)</div>
                                <div style="font-size: 0.85rem; opacity: 0.85;">Phím 2 hoặc →</div>
                            </div>
                        </button>
                    </div>

                    <!-- Feedback Area (Hidden initially) -->
                    <div id="tb3-tf-feedback-box" style="display: none;"></div>
                </div>
            </div>
        `;
    };

    window.tb3AnswerTF = function(userPickTrue) {
        const tbs = window.traBaiP3State;
        if (tbs.tfAnswered) return;
        tbs.tfAnswered = true;

        const currentQ = tbs.tfQuestions[tbs.tfIndex];
        if (!currentQ) return;

        const isUserCorrect = (userPickTrue === currentQ.isMatch);

        if (isUserCorrect) {
            if (window.SoundEffects) window.SoundEffects.playCorrect();
            tbs.tfScore++;
            const scoreValEl = document.getElementById("tb3-tf-score-val");
            if (scoreValEl) scoreValEl.textContent = tbs.tfScore;
            tbs.learnedIds.add(currentQ.item.id);
            saveTraBaiP3Learned();
            window.tb3UpdateHeaderProgress();
        } else {
            if (window.SoundEffects) window.SoundEffects.playWrong();
        }

        tbs.tfReview.push({
            q: currentQ,
            userPickTrue: userPickTrue,
            isUserCorrect: isUserCorrect
        });

        // Hide action buttons
        const actionsBox = document.getElementById("tb3-tf-actions-box");
        if (actionsBox) actionsBox.style.display = "none";

        // Show feedback
        const fbBox = document.getElementById("tb3-tf-feedback-box");
        if (fbBox) {
            let explanation = '';
            if (currentQ.isMatch) {
                explanation = isUserCorrect
                    ? `Chính xác! Từ vừa nghe là "<strong>${currentQ.item.en}</strong>", đúng nghĩa là "<strong>${currentQ.item.vi}</strong>".`
                    : `Đáp án là <strong>ĐÚNG</strong>! Từ vừa nghe là "<strong>${currentQ.item.en}</strong>", có nghĩa là "<strong>${currentQ.item.vi}</strong>".`;
            } else {
                explanation = isUserCorrect
                    ? `Rất tinh mắt! Từ vừa nghe là "<strong>${currentQ.item.en}</strong>" (<em>${currentQ.item.vi}</em>), KHÔNG PHẢI "<em>${currentQ.displayedVi}</em>".`
                    : `Đáp án là <strong>SAI</strong>! Từ vừa phát âm là "<strong>${currentQ.item.en}</strong>" (<em>${currentQ.item.vi}</em>), trong khi màn hình ghi "<em>${currentQ.displayedVi}</em>".`;
            }

            fbBox.innerHTML = `
                <div class="tb-tf-feedback ${isUserCorrect ? 'tb-tf-feedback-correct' : 'tb-tf-feedback-wrong'}">
                    <div style="display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 8px;">
                        <div style="font-size: 1.2rem; font-weight: 800;">
                            ${isUserCorrect ? '🎉 CHÍNH XÁC! (+1 điểm)' : '❌ CHƯA CHÍNH XÁC!'}
                        </div>
                        <button type="button" onclick="playTTS('${currentQ.item.en.replace(/'/g, "\'")}', event)" style="background: white; border: 1px solid currentColor; border-radius: 8px; padding: 4px 10px; cursor: pointer; font-weight: 700; display: inline-flex; align-items: center; gap: 4px;">
                            🔊 Nghe lại
                        </button>
                    </div>

                    <div style="font-size: 1rem; margin-top: 8px; line-height: 1.5;">
                        ${explanation}
                    </div>

                    <div style="background: rgba(255,255,255,0.7); border-radius: 10px; padding: 10px 14px; margin-top: 12px; display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 8px;">
                        <div>
                            <span style="font-weight: 800; font-size: 1.15rem; color: #0f172a;">${currentQ.item.en}</span>
                            ${currentQ.item.ipa ? `<span style="font-family: monospace; font-size: 0.95rem; color: #64748b; margin-left: 6px;">${currentQ.item.ipa}</span>` : ''}
                            <div style="font-size: 0.95rem; color: #334155; font-weight: 600; margin-top: 2px;">➔ ${currentQ.item.vi}</div>
                        </div>
                    </div>

                    <button type="button" id="tb3-tf-next-btn" onclick="window.tb3NextTFQuestion()" style="background: ${isUserCorrect ? '#16a34a' : 'var(--accent-strong)'}; color: white; border: none; padding: 12px 24px; border-radius: 10px; font-weight: 800; font-size: 1.05rem; cursor: pointer; display: flex; align-items: center; justify-content: center; gap: 8px; margin-top: 14px; width: 100%; box-shadow: 0 4px 12px rgba(0,0,0,0.15);">
                        <span>${tbs.tfIndex + 1 === tbs.tfQuestions.length ? 'XEM KẾT QUẢ' : 'CÂU TIẾP THEO (Enter)'}</span>
                        <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="m9 18 6-6 6 6"/></svg>
                    </button>
                </div>
            `;
            fbBox.style.display = "block";

            setTimeout(() => {
                const nextBtn = document.getElementById("tb3-tf-next-btn");
                if (nextBtn) nextBtn.focus();
            }, 80);
        }
    };

    window.tb3NextTFQuestion = function() {
        const tbs = window.traBaiP3State;
        tbs.tfAnswered = false;
        tbs.tfIndex++;
        if (tbs.tfIndex >= tbs.tfQuestions.length) {
            tbs.tfFinished = true;
        }
        window.tb3RenderTrueFalseView(document.getElementById("tb3-active-workspace"));
    };

    window.tb3RenderTFResults = function(workspace) {
        const tbs = window.traBaiP3State;
        const total = tbs.tfQuestions.length;
        const score = tbs.tfScore;
        const percent = total > 0 ? Math.round((score / total) * 100) : 0;

        let icon = "🏆";
        let message = "Xuất sắc! Khả năng phản xạ âm thanh của bạn cực kỳ nhạy bén!";
        let color = "#15803d";
        if (percent < 50) {
            icon = "💪";
            message = "Cần luyện tập thêm! Hãy nghe lại nhiều lần để bắt kịp âm thanh từ vựng nhé!";
            color = "#dc2626";
        } else if (percent < 80) {
            icon = "👏";
            message = "Rất tốt! Bạn nhận diện âm thanh khá chính xác!";
            color = "var(--accent-ink)";
        }

        const wrongQuestions = tbs.tfReview.filter(r => !r.isUserCorrect);

        let reviewListHtml = '';
        tbs.tfReview.forEach((r, idx) => {
            const item = r.q.item;
            reviewListHtml += `
                <div style="background: #ffffff; border: 1.5px solid ${r.isUserCorrect ? '#86efac' : '#fca5a5'}; border-radius: 12px; padding: 14px 18px; display: flex; justify-content: space-between; align-items: center; gap: 12px; flex-wrap: wrap;">
                    <div style="display: flex; flex-direction: column; gap: 4px;">
                        <div style="font-weight: 700; color: #0f172a; font-size: 1.05rem;">
                            Câu ${idx + 1}: ${r.isUserCorrect ? '✔ ĐÚNG' : '✖ SAI'} — Từ phát âm: <strong>"${item.en}"</strong>
                        </div>
                        <div style="font-size: 0.95rem; color: #334155;">
                            Màn hình ghi: "<em>${r.q.displayedVi}</em>" ➔ Đáp án thực tế là: <strong>${r.q.isMatch ? 'ĐÚNG' : 'SAI'}</strong> (Bạn đã chọn: <strong>${r.userPickTrue ? 'ĐÚNG' : 'SAI'}</strong>)
                        </div>
                        <div style="font-size: 0.9rem; color: #166534; font-weight: 600;">
                            Nghĩa chính xác: <strong>${item.vi}</strong> ${item.ipa ? `<span style="font-family: monospace; font-size: 0.85rem; color: #64748b;">${item.ipa}</span>` : ''}
                        </div>
                    </div>
                    <button type="button" onclick="playTTS('${item.en.replace(/'/g, "\'")}', event)" style="background: #f8fafc; border: 1px solid #cbd5e1; border-radius: 8px; padding: 6px 12px; font-weight: 700; color: #0284c7; cursor: pointer; display: inline-flex; align-items: center; gap: 4px;">
                        🔊 Nghe
                    </button>
                </div>
            `;
        });

        workspace.innerHTML = `
            <div style="max-width: 720px; margin: 0 auto; display: flex; flex-direction: column; gap: 24px;">
                <div style="background: #ffffff; border: 1.5px solid #e2e8f0; border-radius: 20px; padding: 36px 30px; text-align: center; box-shadow: 0 8px 30px rgba(0,0,0,0.06);">
                    <div style="font-size: 3.5rem; margin-bottom: 8px;">${icon}</div>
                    <h2 style="font-size: 1.8rem; font-weight: 800; color: #0f172a; margin-bottom: 8px;">KẾT QUẢ PHẢN XẠ ÂM THANH</h2>
                    <div style="font-size: 2.8rem; font-weight: 900; color: ${color}; line-height: 1.2; margin-bottom: 8px;">
                        ${score} / ${total}
                    </div>
                    <div style="font-size: 1.15rem; font-weight: 700; color: #64748b; margin-bottom: 14px;">
                        Độ chính xác: <strong>${percent}%</strong>
                    </div>
                    <p style="color: #475569; font-size: 1.05rem; line-height: 1.6; max-width: 520px; margin: 0 auto 24px auto;">
                        ${message}
                    </p>

                    <div style="display: flex; gap: 12px; justify-content: center; flex-wrap: wrap;">
                        <button type="button" onclick="window.tb3StartTrueFalse()" style="background: #10b981; color: white; border: none; padding: 12px 24px; border-radius: 10px; font-weight: 800; font-size: 0.98rem; cursor: pointer; display: inline-flex; align-items: center; gap: 8px;">
                            🔄 Làm lại đề mới
                        </button>
                        ${wrongQuestions.length > 0 ? `
                        <button type="button" onclick="window.tb3RetryWrongTF()" style="background: #fee2e2; color: #b91c1c; border: 1.5px solid #fca5a5; padding: 12px 22px; border-radius: 10px; font-weight: 800; font-size: 0.98rem; cursor: pointer; display: inline-flex; align-items: center; gap: 8px;">
                            🎯 Ôn lại ${wrongQuestions.length} câu làm sai
                        </button>
                        ` : ''}
                        <button type="button" onclick="window.tb3SetMode('quiz')" style="background: var(--accent-strong); color: white; border: none; padding: 12px 22px; border-radius: 10px; font-weight: 800; font-size: 0.98rem; cursor: pointer;">
                            ⚡ Chuyển sang Trắc nghiệm 4 đáp án
                        </button>
                    </div>
                </div>

                <div style="display: flex; flex-direction: column; gap: 10px;">
                    <div style="font-size: 1.1rem; font-weight: 800; color: #334155; padding-left: 4px;">
                        CHI TIẾT BÀI LÀM:
                    </div>
                    ${reviewListHtml}
                </div>
            </div>
        `;
    };

    window.tb3RetryWrongTF = function() {
        const tbs = window.traBaiP3State;
        const wrongItems = tbs.tfReview.filter(r => !r.isUserCorrect).map(r => r.q.item);
        if (wrongItems.length > 0) {
            window.tb3StartTrueFalse(wrongItems);
        }
    };

    // ================= PART 01: TRUE / FALSE REFLEX MODE (NGHE ÂM THANH CHỌN ĐÚNG / SAI) =================
    window.tbSelectTFBatch = function(batch, btnEl) {
        window.traBaiState.tfBatch = batch;
        const siblings = btnEl.parentElement.querySelectorAll(".tb-scope-chip");
        siblings.forEach(s => s.classList.remove("active"));
        btnEl.classList.add("active");
    };

    window.tbStartTrueFalse = function(customItems = null) {
        const tbs = window.traBaiState;
        const scopeItems = getTraBaiFilteredItems();
        let pool = customItems;
        if (!pool) {
            pool = slicePart1Batch(scopeItems, tbs.tfBatch);
        }
        if (!pool || pool.length === 0) return;

        const allItems = scopeItems;
        const shuffled = shuffleTraBaiArray([...pool]);
        const questions = [];

        shuffled.forEach(item => {
            const isMatch = Math.random() >= 0.5;
            let displayedVi = item.vi;
            if (!isMatch && allItems.length > 1) {
                const distractors = allItems.filter(d => d.vi !== item.vi);
                if (distractors.length > 0) {
                    const pick = distractors[Math.floor(Math.random() * distractors.length)];
                    displayedVi = pick.vi;
                }
            }
            questions.push({
                item: item,
                displayedVi: displayedVi,
                isMatch: (displayedVi === item.vi)
            });
        });

        tbs.tfQuestions = questions;
        tbs.tfIndex = 0;
        tbs.tfScore = 0;
        tbs.tfAnswered = false;
        tbs.tfFinished = false;
        tbs.tfReview = [];

        window.tbRenderTrueFalseView(document.getElementById("tb-active-workspace"));
    };

    window.tbRenderTrueFalseView = function(workspace) {
        const tbs = window.traBaiState;
        const items = getTraBaiFilteredItems();

        if (tbs.tfFinished && tbs.tfQuestions.length > 0) {
            window.tbRenderTFResults(workspace);
            return;
        }

        // Show intro screen if no questions loaded yet
        if (!tbs.tfQuestions || tbs.tfQuestions.length === 0) {
            let secTitleText = "TRANH 1 NGƯỜI";
            if (state.part01ActiveSection === "dang_02") secTitleText = "TRANH NHIỀU NGƯỜI";
            else if (state.part01ActiveSection === "dang_03") secTitleText = "TRANH MÔ TẢ VẬT";

            const batchChipsHtml = generatePart1BatchChips(items.length, tbs.tfBatch, 'window.tbSelectTFBatch');

            workspace.innerHTML = `
                <div style="background: #ffffff; border: 1.5px solid #e2e8f0; border-radius: 18px; padding: 40px 30px; text-align: center; max-width: 700px; margin: 0 auto; box-shadow: 0 4px 20px rgba(0,0,0,0.04);">
                    <div style="font-size: 3.2rem; margin-bottom: 12px;">🎧</div>
                    <h3 style="font-size: 1.45rem; font-weight: 800; color: #0f172a; margin-bottom: 10px;">
                        NGHE ÂM THANH CHỌN ĐÚNG / SAI: ${secTitleText}
                    </h3>
                    <p style="color: #64748b; font-size: 1.05rem; line-height: 1.6; max-width: 560px; margin: 0 auto 22px auto;">
                        Lắng nghe phát âm chuẩn của từ vựng tiếng Anh ➔ Đối chiếu nhanh với nghĩa tiếng Việt hiển thị trên màn hình ➔ Chọn <strong>ĐÚNG</strong> hoặc <strong>SAI</strong>. Rèn luyện phản xạ nghe tức thì!
                    </p>

                    <div style="display: flex; flex-direction: column; align-items: center; gap: 10px; margin-bottom: 24px;">
                        <div style="font-size: 0.9rem; font-weight: 700; color: #475569; text-transform: uppercase;">Chọn đợt từ muốn luyện tập:</div>
                        <div style="display: flex; gap: 8px; justify-content: center; flex-wrap: wrap; max-width: 560px;">
                            ${batchChipsHtml}
                        </div>
                    </div>

                    <button type="button" onclick="window.tbStartTrueFalse()" style="background: linear-gradient(135deg, #10b981, #059669); color: white; border: none; padding: 14px 38px; border-radius: 12px; font-size: 1.15rem; font-weight: 800; cursor: pointer; box-shadow: 0 4px 16px rgba(16,185,129,0.3); transition: all 0.2s;" onmouseover="this.style.transform='scale(1.03)'" onmouseout="this.style.transform='scale(1)'">
                        🚀 BẮT ĐẦU NGHE PHẢN XẠ
                    </button>
                </div>
            `;
            return;
        }

        const qIndex = tbs.tfIndex;
        const q = tbs.tfQuestions[qIndex];
        if (!q) {
            tbs.tfFinished = true;
            window.tbRenderTrueFalseView(workspace);
            return;
        }

        // Auto-play audio on question load
        setTimeout(() => {
            if (!tbs.tfAnswered && tbs.tfQuestions[tbs.tfIndex] === q) {
                playTTS(q.item.en);
            }
        }, 180);

        const totalQ = tbs.tfQuestions.length;
        const progressPct = Math.round(((qIndex + 1) / totalQ) * 100);

        workspace.innerHTML = `
            <div style="max-width: 700px; margin: 0 auto; display: flex; flex-direction: column; gap: 20px;">
                <!-- Top Progress Bar -->
                <div style="display: flex; justify-content: space-between; align-items: center; padding: 0 4px;">
                    <div style="font-weight: 800; color: #475569; font-size: 0.95rem; letter-spacing: 0.05em;">
                        CÂU ${qIndex + 1} / ${totalQ}
                    </div>
                    <div style="font-weight: 800; color: #15803d; font-size: 0.95rem; background: #dcfce7; padding: 4px 12px; border-radius: 20px;">
                        🎯 ĐIỂM: <span id="tb-tf-score-val">${tbs.tfScore}</span>
                    </div>
                </div>
                <div style="width: 100%; background: #e2e8f0; height: 8px; border-radius: 4px; overflow: hidden;">
                    <div style="width: ${progressPct}%; height: 100%; background: linear-gradient(90deg, #10b981, #059669); transition: width 0.3s ease;"></div>
                </div>

                <!-- True / False Card -->
                <div class="tb-tf-card" id="tb-tf-card">
                    <div style="font-size: 0.85rem; font-weight: 800; color: #0284c7; text-transform: uppercase; letter-spacing: 0.08em; margin-bottom: 12px;">
                        🎧 NGHE ÂM THANH & KIỂM TRA NGHĨA
                    </div>

                    <!-- Audio Replay Button -->
                    <button type="button" class="tb-tf-audio-btn" onclick="window.tbReplayTFCurrentAudio(event)">
                        <span style="font-size: 1.4rem;">🔊</span>
                        <span>BẤM ĐỂ NGHE PHÁT ÂM (Phím Space)</span>
                    </button>

                    <div style="font-size: 0.95rem; font-weight: 700; color: #475569; margin-top: 22px; text-transform: uppercase; letter-spacing: 0.04em;">
                        Nghĩa tiếng Việt đang hiển thị:
                    </div>

                    <!-- Displayed Meaning -->
                    <div class="tb-tf-meaning-box">
                        "${q.displayedVi}"
                    </div>

                    <div style="font-size: 0.95rem; color: #334155; margin-bottom: 12px; font-weight: 600;">
                        Nghĩa trên là <strong style="color: #16a34a;">ĐÚNG</strong> hay <strong style="color: #dc2626;">SAI</strong> so với từ tiếng Anh vừa phát âm?
                    </div>

                    <!-- Action Buttons -->
                    <div class="tb-tf-actions" id="tb-tf-actions-box">
                        <button type="button" class="tb-tf-btn tb-tf-btn-true" onclick="window.tbAnswerTF(true)">
                            <span style="font-size: 2rem;">✔️</span>
                            <div>
                                <div style="font-size: 1.25rem; font-weight: 800;">ĐÚNG (TRUE)</div>
                                <div style="font-size: 0.85rem; opacity: 0.85;">Phím 1 hoặc ←</div>
                            </div>
                        </button>
                        <button type="button" class="tb-tf-btn tb-tf-btn-false" onclick="window.tbAnswerTF(false)">
                            <span style="font-size: 2rem;">❌</span>
                            <div>
                                <div style="font-size: 1.25rem; font-weight: 800;">SAI (FALSE)</div>
                                <div style="font-size: 0.85rem; opacity: 0.85;">Phím 2 hoặc →</div>
                            </div>
                        </button>
                    </div>

                    <!-- Feedback Area (Hidden initially) -->
                    <div id="tb-tf-feedback-box" style="display: none;"></div>
                </div>
            </div>
        `;
    };

    window.tbReplayTFCurrentAudio = function(e) {
        if (e && e.stopPropagation) e.stopPropagation();
        const tbs = window.traBaiState;
        if (tbs && tbs.tfQuestions && tbs.tfQuestions[tbs.tfIndex]) {
            playTTS(tbs.tfQuestions[tbs.tfIndex].item.en);
        }
    };

    window.tbAnswerTF = function(userPickTrue) {
        const tbs = window.traBaiState;
        if (tbs.tfAnswered) return;
        tbs.tfAnswered = true;

        const currentQ = tbs.tfQuestions[tbs.tfIndex];
        if (!currentQ) return;

        const isUserCorrect = (userPickTrue === currentQ.isMatch);

        if (isUserCorrect) {
            if (window.SoundEffects) window.SoundEffects.playCorrect();
            tbs.tfScore++;
            const scoreValEl = document.getElementById("tb-tf-score-val");
            if (scoreValEl) scoreValEl.textContent = tbs.tfScore;
            tbs.learnedIds.add(currentQ.item.id);
            saveTraBaiLearned();
            if (typeof window.tbUpdateHeaderProgress === "function") {
                window.tbUpdateHeaderProgress();
            }
        } else {
            if (window.SoundEffects) window.SoundEffects.playWrong();
        }

        tbs.tfReview.push({
            q: currentQ,
            userPickTrue: userPickTrue,
            isUserCorrect: isUserCorrect
        });

        // Hide action buttons
        const actionsBox = document.getElementById("tb-tf-actions-box");
        if (actionsBox) actionsBox.style.display = "none";

        // Show feedback
        const fbBox = document.getElementById("tb-tf-feedback-box");
        if (fbBox) {
            let explanation = '';
            if (currentQ.isMatch) {
                explanation = isUserCorrect
                    ? `Chính xác! Từ vừa nghe là "<strong>${currentQ.item.en}</strong>", đúng nghĩa là "<strong>${currentQ.item.vi}</strong>".`
                    : `Đáp án là <strong>ĐÚNG</strong>! Từ vừa nghe là "<strong>${currentQ.item.en}</strong>", có nghĩa là "<strong>${currentQ.item.vi}</strong>".`;
            } else {
                explanation = isUserCorrect
                    ? `Rất tinh mắt! Từ vừa nghe là "<strong>${currentQ.item.en}</strong>" (<em>${currentQ.item.vi}</em>), KHÔNG PHẢI "<em>${currentQ.displayedVi}</em>".`
                    : `Đáp án là <strong>SAI</strong>! Từ vừa phát âm là "<strong>${currentQ.item.en}</strong>" (<em>${currentQ.item.vi}</em>), trong khi màn hình ghi "<em>${currentQ.displayedVi}</em>".`;
            }

            fbBox.innerHTML = `
                <div class="tb-tf-feedback ${isUserCorrect ? 'tb-tf-feedback-correct' : 'tb-tf-feedback-wrong'}">
                    <div style="display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 8px;">
                        <div style="font-size: 1.2rem; font-weight: 800;">
                            ${isUserCorrect ? '🎉 CHÍNH XÁC! (+1 điểm)' : '❌ CHƯA CHÍNH XÁC!'}
                        </div>
                        <button type="button" onclick="window.tbReplayTFCurrentAudio(event)" style="background: white; border: 1.5px solid currentColor; border-radius: 8px; padding: 6px 12px; cursor: pointer; font-weight: 700; display: inline-flex; align-items: center; gap: 6px; box-shadow: 0 2px 6px rgba(0,0,0,0.06);">
                            🔊 Nghe lại
                        </button>
                    </div>

                    <div style="font-size: 1rem; margin-top: 8px; line-height: 1.5;">
                        ${explanation}
                    </div>

                    <div style="background: rgba(255,255,255,0.7); border-radius: 10px; padding: 10px 14px; margin-top: 12px; display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 8px;">
                        <div>
                            <span style="font-weight: 800; font-size: 1.15rem; color: #0f172a;">${currentQ.item.en}</span>
                            ${currentQ.item.ipa ? `<span style="font-family: monospace; font-size: 0.95rem; color: #64748b; margin-left: 6px;">${currentQ.item.ipa}</span>` : ''}
                            <div style="font-size: 0.95rem; color: #334155; font-weight: 600; margin-top: 2px;">➔ ${currentQ.item.vi}</div>
                        </div>
                    </div>

                    <button type="button" id="tb-tf-next-btn" onclick="window.tbNextTFQuestion()" style="background: ${isUserCorrect ? '#16a34a' : 'var(--accent-strong)'}; color: white; border: none; padding: 12px 24px; border-radius: 10px; font-weight: 800; font-size: 1.05rem; cursor: pointer; display: flex; align-items: center; justify-content: center; gap: 8px; margin-top: 14px; width: 100%; box-shadow: 0 4px 12px rgba(0,0,0,0.15);">
                        <span>${tbs.tfIndex + 1 === tbs.tfQuestions.length ? 'XEM KẾT QUẢ' : 'CÂU TIẾP THEO (Enter)'}</span>
                        <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="m9 18 6-6 6 6"/></svg>
                    </button>
                </div>
            `;
            fbBox.style.display = "block";

            setTimeout(() => {
                const nextBtn = document.getElementById("tb-tf-next-btn");
                if (nextBtn) nextBtn.focus();
            }, 80);
        }
    };

    window.tbNextTFQuestion = function() {
        const tbs = window.traBaiState;
        tbs.tfAnswered = false;
        tbs.tfIndex++;
        if (tbs.tfIndex >= tbs.tfQuestions.length) {
            tbs.tfFinished = true;
        }
        window.tbRenderTrueFalseView(document.getElementById("tb-active-workspace"));
    };

    window.tbRenderTFResults = function(workspace) {
        const tbs = window.traBaiState;
        const total = tbs.tfQuestions.length;
        const score = tbs.tfScore;
        const percent = total > 0 ? Math.round((score / total) * 100) : 0;

        let icon = "🏆";
        let message = "Xuất sắc! Khả năng phản xạ âm thanh của bạn cực kỳ nhạy bén!";
        let color = "#15803d";
        if (percent < 50) {
            icon = "💪";
            message = "Cần luyện tập thêm! Hãy nghe lại nhiều lần để bắt kịp âm thanh từ vựng nhé!";
            color = "#dc2626";
        } else if (percent < 80) {
            icon = "👏";
            message = "Rất tốt! Bạn nhận diện âm thanh khá chính xác!";
            color = "var(--accent-ink)";
        }

        const wrongQuestions = tbs.tfReview.filter(r => !r.isUserCorrect);

        let reviewListHtml = '';
        tbs.tfReview.forEach((r, idx) => {
            const item = r.q.item;
            reviewListHtml += `
                <div style="background: #ffffff; border: 1.5px solid ${r.isUserCorrect ? '#86efac' : '#fca5a5'}; border-radius: 12px; padding: 14px 18px; display: flex; justify-content: space-between; align-items: center; gap: 12px; flex-wrap: wrap;">
                    <div style="display: flex; flex-direction: column; gap: 4px;">
                        <div style="font-weight: 700; color: #0f172a; font-size: 1.05rem;">
                            Câu ${idx + 1}: ${r.isUserCorrect ? '✔ ĐÚNG' : '✖ SAI'} — Từ phát âm: <strong>"${item.en}"</strong>
                        </div>
                        <div style="font-size: 0.95rem; color: #334155;">
                            Màn hình ghi: "<em>${r.q.displayedVi}</em>" ➔ Đáp án thực tế là: <strong>${r.q.isMatch ? 'ĐÚNG' : 'SAI'}</strong> (Bạn đã chọn: <strong>${r.userPickTrue ? 'ĐÚNG' : 'SAI'}</strong>)
                        </div>
                        <div style="font-size: 0.9rem; color: #166534; font-weight: 600;">
                            Nghĩa chính xác: <strong>${item.vi}</strong> ${item.ipa ? `<span style="font-family: monospace; font-size: 0.85rem; color: #64748b;">${item.ipa}</span>` : ''}
                        </div>
                    </div>
                    <button type="button" onclick="playTTS(this.dataset.en, event)" data-en="${item.en.replace(/"/g, '&quot;')}" style="background: #f8fafc; border: 1px solid #cbd5e1; border-radius: 8px; padding: 6px 12px; font-weight: 700; color: #0284c7; cursor: pointer; display: inline-flex; align-items: center; gap: 4px;">
                        🔊 Nghe
                    </button>
                </div>
            `;
        });

        workspace.innerHTML = `
            <div style="max-width: 720px; margin: 0 auto; display: flex; flex-direction: column; gap: 24px;">
                <div style="background: #ffffff; border: 1.5px solid #e2e8f0; border-radius: 20px; padding: 36px 30px; text-align: center; box-shadow: 0 8px 30px rgba(0,0,0,0.06);">
                    <div style="font-size: 3.5rem; margin-bottom: 8px;">${icon}</div>
                    <h2 style="font-size: 1.8rem; font-weight: 800; color: #0f172a; margin-bottom: 8px;">KẾT QUẢ PHẢN XẠ ÂM THANH</h2>
                    <div style="font-size: 2.8rem; font-weight: 900; color: ${color}; line-height: 1.2; margin-bottom: 8px;">
                        ${score} / ${total}
                    </div>
                    <div style="font-size: 1.15rem; font-weight: 700; color: #64748b; margin-bottom: 14px;">
                        Độ chính xác: <strong>${percent}%</strong>
                    </div>
                    <p style="color: #475569; font-size: 1.05rem; line-height: 1.6; max-width: 520px; margin: 0 auto 24px auto;">
                        ${message}
                    </p>

                    <div style="display: flex; gap: 12px; justify-content: center; flex-wrap: wrap;">
                        <button type="button" onclick="window.tbStartTrueFalse()" style="background: #10b981; color: white; border: none; padding: 12px 24px; border-radius: 10px; font-weight: 800; font-size: 0.98rem; cursor: pointer; display: inline-flex; align-items: center; gap: 8px;">
                            🔄 Làm lại đề mới
                        </button>
                        ${wrongQuestions.length > 0 ? `
                        <button type="button" onclick="window.tbRetryWrongTF()" style="background: #fee2e2; color: #b91c1c; border: 1.5px solid #fca5a5; padding: 12px 22px; border-radius: 10px; font-weight: 800; font-size: 0.98rem; cursor: pointer; display: inline-flex; align-items: center; gap: 8px;">
                            🎯 Ôn lại ${wrongQuestions.length} câu làm sai
                        </button>
                        ` : ''}
                        <button type="button" onclick="window.tbSetMode('quiz')" style="background: var(--accent-strong); color: white; border: none; padding: 12px 22px; border-radius: 10px; font-weight: 800; font-size: 0.98rem; cursor: pointer;">
                            ⚡ Chuyển sang Trắc nghiệm 4 đáp án
                        </button>
                    </div>
                </div>

                <div style="display: flex; flex-direction: column; gap: 10px;">
                    <div style="font-size: 1.1rem; font-weight: 800; color: #334155; padding-left: 4px;">
                        CHI TIẾT BÀI LÀM:
                    </div>
                    ${reviewListHtml}
                </div>
            </div>
        `;
    };

    window.tbRetryWrongTF = function() {
        const tbs = window.traBaiState;
        const wrongItems = tbs.tfReview.filter(r => !r.isUserCorrect).map(r => r.q.item);
        if (wrongItems.length > 0) {
            window.tbStartTrueFalse(wrongItems);
        }
    };

    // ================= DICTATION MODE (NGHE & GÕ CHỮ) =================
    window.tb3SelectDictBatch = function(batch, btnEl) {
        window.traBaiP3State.dictBatch = batch;
        const siblings = btnEl.parentElement.querySelectorAll(".tb-scope-chip");
        siblings.forEach(s => s.classList.remove("active"));
        btnEl.classList.add("active");
    };

    window.tb3StartDictation = function(customItems = null) {
        const tbs = window.traBaiP3State;
        const scopeItems = getTraBaiP3FilteredItems();
        let pool = customItems;
        if (!pool) {
            const batch = tbs.dictBatch || 'all';
            if (batch === 'b1') pool = scopeItems.slice(0, 25);
            else if (batch === 'b2') pool = scopeItems.slice(25, 50);
            else if (batch === 'b3') pool = scopeItems.slice(50, 100);
            else pool = scopeItems;
        }
        if (!pool || pool.length === 0) return;

        tbs.dictQuestions = shuffleTraBaiArray(pool);
        tbs.dictIndex = 0;
        tbs.dictScore = 0;
        tbs.dictAnswered = false;
        tbs.dictFinished = false;
        tbs.dictReview = [];

        window.tb3RenderDictationView(document.getElementById("tb3-active-workspace"));
    };

    window.tb3RenderDictationView = function(workspace) {
        const tbs = window.traBaiP3State;
        const items = getTraBaiP3FilteredItems();

        if (tbs.dictFinished && tbs.dictQuestions.length > 0) {
            window.tb3RenderDictResults(workspace);
            return;
        }

        if (!tbs.dictQuestions || tbs.dictQuestions.length === 0) {
            let batchChipsHtml = '';
            if (items.length > 50) {
                batchChipsHtml = `
                    <button type="button" class="tb-scope-chip ${(tbs.dictBatch || 'all') === 'all' ? 'active' : ''}" onclick="window.tb3SelectDictBatch('all', this)">
                        🌟 Tất cả (${items.length} từ)
                    </button>
                    <button type="button" class="tb-scope-chip ${tbs.dictBatch === 'b1' ? 'active' : ''}" onclick="window.tb3SelectDictBatch('b1', this)">
                        Chặng 1: 1 - 25
                    </button>
                    <button type="button" class="tb-scope-chip ${tbs.dictBatch === 'b2' ? 'active' : ''}" onclick="window.tb3SelectDictBatch('b2', this)">
                        Chặng 2: 26 - 50
                    </button>
                    <button type="button" class="tb-scope-chip ${tbs.dictBatch === 'b3' ? 'active' : ''}" onclick="window.tb3SelectDictBatch('b3', this)">
                        Chặng 3: 51 - 100
                    </button>
                `;
            } else if (items.length > 20) {
                batchChipsHtml = `
                    <button type="button" class="tb-scope-chip ${(tbs.dictBatch || 'all') === 'all' ? 'active' : ''}" onclick="window.tb3SelectDictBatch('all', this)">
                        🌟 Tất cả (${items.length} từ)
                    </button>
                    <button type="button" class="tb-scope-chip ${tbs.dictBatch === 'b1' ? 'active' : ''}" onclick="window.tb3SelectDictBatch('b1', this)">
                        10 từ
                    </button>
                    <button type="button" class="tb-scope-chip ${tbs.dictBatch === 'b2' ? 'active' : ''}" onclick="window.tb3SelectDictBatch('b2', this)">
                        20 từ
                    </button>
                `;
            } else {
                batchChipsHtml = `
                    <button type="button" class="tb-scope-chip active" onclick="window.tb3SelectDictBatch('all', this)">
                        🌟 Tất cả (${items.length} từ)
                    </button>
                `;
            }

            const currentSec = state.part03Data ? state.part03Data.find(s => s.id === tbs.currentSectionId) : null;
            let sectionName = currentSec ? currentSec.title.replace(/<[^>]+>/g, '').trim() : "dạng câu hỏi này";

            workspace.innerHTML = `
                <div style="background: #ffffff; border: 1.5px solid #e2e8f0; border-radius: 18px; padding: 40px 30px; text-align: center; max-width: 700px; margin: 0 auto; box-shadow: 0 4px 20px rgba(0,0,0,0.04);">
                    <div style="font-size: 3.2rem; margin-bottom: 12px;">✍️</div>
                    <h3 style="font-size: 1.45rem; font-weight: 800; color: #0f172a; margin-bottom: 10px;">
                        NGHE VÀ GÕ CHỮ: ${sectionName.toUpperCase()}
                    </h3>
                    <p style="color: #64748b; font-size: 1.05rem; line-height: 1.6; max-width: 560px; margin: 0 auto 22px auto;">
                        Luyện tập nghe phát âm và gõ lại chính xác từng từ / cụm từ tiếng Anh của dạng câu hỏi này. Phương pháp này giúp khắc phục triệt để lỗi nghe thiếu âm cuối (ending sounds) và nhớ mặt chữ chuẩn xác.
                    </p>

                    <div style="display: flex; flex-direction: column; align-items: center; gap: 10px; margin-bottom: 24px;">
                        <div style="font-size: 0.9rem; font-weight: 700; color: #475569; text-transform: uppercase;">Chọn phạm vi luyện gõ:</div>
                        <div style="display: flex; gap: 10px; justify-content: center; flex-wrap: wrap;">
                            ${batchChipsHtml}
                        </div>
                    </div>

                    <button type="button" onclick="window.tb3StartDictation()" style="background: linear-gradient(135deg, #0284c7, #0369a1); color: white; border: none; padding: 14px 38px; border-radius: 12px; font-size: 1.15rem; font-weight: 800; cursor: pointer; box-shadow: 0 4px 16px rgba(2,132,199,0.3); transition: all 0.2s;" onmouseover="this.style.transform='scale(1.03)'" onmouseout="this.style.transform='scale(1)'">
                        🚀 BẮT ĐẦU NGHE & GÕ CHỮ
                    </button>
                </div>
            `;
            return;
        }

        const dIndex = tbs.dictIndex;
        const currentItem = tbs.dictQuestions[dIndex];
        if (!currentItem) {
            tbs.dictFinished = true;
            window.tb3RenderDictationView(workspace);
            return;
        }

        const progressPercent = Math.round(((dIndex + 1) / tbs.dictQuestions.length) * 100);

        workspace.innerHTML = `
            <div class="tb-dict-container">
                <!-- Header with Progress -->
                <div style="background: #ffffff; border: 1.5px solid #e2e8f0; border-radius: 14px; padding: 16px 22px; display: flex; flex-direction: column; gap: 8px; box-shadow: 0 2px 8px rgba(0,0,0,0.03);">
                    <div style="display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 10px;">
                        <div style="display: flex; align-items: center; gap: 12px;">
                            <span style="font-weight: 800; color: #0284c7; font-size: 1.15rem;">CÂU ${dIndex + 1} / ${tbs.dictQuestions.length}</span>
                            <span style="background: #f1f5f9; color: #64748b; padding: 3px 10px; border-radius: 20px; font-size: 0.82rem; font-weight: 700;">
                                ${currentItem.category}
                            </span>
                        </div>
                        <div style="display: flex; align-items: center; gap: 16px;">
                            <label style="display: inline-flex; align-items: center; gap: 6px; font-size: 0.88rem; font-weight: 600; color: #475569; cursor: pointer; user-select: none;">
                                <input type="checkbox" id="tb3-dict-autoplay-cb" ${tbs.dictAutoPlay ? 'checked' : ''} onchange="window.tb3ToggleDictAutoPlay(this.checked)" style="cursor: pointer; width: 16px; height: 16px;">
                                <span>Tự động phát âm</span>
                            </label>
                            <div style="font-weight: 800; color: #16a34a; font-size: 1.05rem; display: flex; align-items: center; gap: 6px;">
                                <span>Đúng:</span> <span id="tb3-dict-score-val" style="background: #dcfce7; padding: 2px 10px; border-radius: 8px;">${tbs.dictScore}</span>
                            </div>
                        </div>
                    </div>
                    <div style="width: 100%; background: #e2e8f0; height: 6px; border-radius: 4px; overflow: hidden;">
                        <div style="width: ${progressPercent}%; height: 100%; background: linear-gradient(90deg, #0284c7, #38bdf8); transition: width 0.3s ease;"></div>
                    </div>
                </div>

                <!-- Main Dictation Card -->
                <div class="tb-dict-card">
                    <div style="display: flex; flex-direction: column; align-items: center; gap: 12px;">
                        <button type="button" class="tb-dict-audio-btn" onclick="playTTS('${currentItem.en.replace(/'/g, "\'")}', event)">
                            <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"></polygon><path d="M19.07 4.93a10 10 0 0 1 0 14.14M15.54 8.46a5 5 0 0 1 0 7.07"></path></svg>
                            <span>Bấm để nghe phát âm</span>
                        </button>
                        <div style="display: flex; gap: 10px; align-items: center;">
                            <button type="button" class="tb-dict-slow-btn" onclick="playTTS('${currentItem.en.replace(/'/g, "\'")}', event, 0.78)" title="Nghe với tốc độ chậm hơn">
                                <span>🐢</span> Nghe chậm (0.8x)
                            </button>
                            <span style="font-size: 0.8rem; color: #94a3b8;">Phím tắt: Ctrl + Space để nghe lại</span>
                        </div>
                    </div>

                    <!-- Meaning Hint -->
                    <div style="background: #f8fafc; border: 1px dashed #cbd5e1; border-radius: 12px; padding: 12px 20px; max-width: 560px; width: 100%;">
                        <div style="font-size: 0.85rem; font-weight: 700; color: #64748b; text-transform: uppercase; margin-bottom: 4px;">
                            💡 Gợi ý nghĩa tiếng Việt:
                        </div>
                        <div style="font-size: 1.35rem; font-weight: 800; color: #166534;">
                            "${currentItem.vi}"
                        </div>
                        <div style="display: flex; gap: 8px; font-size: 0.82rem; color: #94a3b8; margin-top: 4px;">
                            ${currentItem.pos ? `<span>Từ loại: <em>${currentItem.pos}</em></span> • ` : ''}
                            <span>${currentItem.sectionTitle || 'Part 03'}</span>
                        </div>
                    </div>

                    <!-- Typing Input Field -->
                    <div style="width: 100%; max-width: 620px; display: flex; flex-direction: column; gap: 12px;">
                        <input type="text" id="tb3-dict-input" class="tb-dict-input" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false" placeholder="Gõ từ hoặc cụm từ bạn nghe được tại đây... (Nhấn Enter)" onkeydown="window.tb3HandleDictInputKeydown(event)">
                        
                        <div id="tb3-dict-action-buttons" style="display: flex; justify-content: center; gap: 12px;">
                            <button type="button" id="tb3-dict-submit-btn" onclick="window.tb3CheckDictation()" style="background: var(--accent-strong); color: white; border: none; padding: 12px 28px; border-radius: 10px; font-weight: 800; font-size: 1rem; cursor: pointer; display: inline-flex; align-items: center; gap: 6px; box-shadow: 0 4px 12px rgba(37,99,235,0.25);">
                                <span>Kiểm tra (Enter)</span>
                            </button>
                            <button type="button" onclick="window.tb3SkipDictation()" style="background: #ffffff; color: #64748b; border: 1.5px solid #cbd5e1; padding: 12px 20px; border-radius: 10px; font-weight: 700; font-size: 0.95rem; cursor: pointer;">
                                <span>Xem đáp án</span>
                            </button>
                        </div>
                    </div>

                    <!-- Result Feedback Area -->
                    <div id="tb3-dict-feedback-area" style="display: none; width: 100%; max-width: 620px;"></div>
                </div>
            </div>
        `;

        setTimeout(() => {
            const input = document.getElementById("tb3-dict-input");
            if (input) input.focus();
        }, 100);

        if (tbs.dictAutoPlay) {
            setTimeout(() => {
                playTTS(currentItem.en);
            }, 250);
        }
    };

    window.tb3CheckDictation = function() {
        const tbs = window.traBaiP3State;
        if (tbs.dictAnswered) return;

        const inputEl = document.getElementById("tb3-dict-input");
        if (!inputEl) return;
        const userInput = inputEl.value.trim();
        const currentItem = tbs.dictQuestions[tbs.dictIndex];
        if (!currentItem) return;

        tbs.dictAnswered = true;
        inputEl.disabled = true;

        const normUser = normalizeDictationText(userInput);
        const normTarget = normalizeDictationText(currentItem.en);
        const isMatch = normUser === normTarget;

        if (isMatch) {
            if (window.SoundEffects) window.SoundEffects.playCorrect();
            tbs.dictScore++;
            const scoreEl = document.getElementById("tb3-dict-score-val");
            if (scoreEl) scoreEl.textContent = tbs.dictScore;
            tbs.learnedIds.add(currentItem.id);
            saveTraBaiP3Learned();
            window.tb3UpdateHeaderProgress();
        } else {
            if (window.SoundEffects) window.SoundEffects.playWrong();
        }

        tbs.dictReview.push({
            item: currentItem,
            userInput: userInput,
            isCorrect: isMatch
        });

        const actionBtns = document.getElementById("tb3-dict-action-buttons");
        if (actionBtns) actionBtns.style.display = "none";

        const fbArea = document.getElementById("tb3-dict-feedback-area");
        if (fbArea) {
            if (isMatch) {
                fbArea.innerHTML = `
                    <div class="tb-dict-result-box tb-dict-result-correct">
                        <div style="display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 8px;">
                            <div style="font-size: 1.15rem; font-weight: 800;">
                                🎉 Chính xác 100%! Xuất sắc!
                            </div>
                            <button type="button" onclick="playTTS('${currentItem.en.replace(/'/g, "\'")}', event)" style="background: white; border: 1px solid #86efac; border-radius: 8px; padding: 4px 10px; cursor: pointer; color: #166534; font-weight: 700; display: inline-flex; align-items: center; gap: 4px;">
                                🔊 Nghe lại
                            </button>
                        </div>
                        <div style="font-size: 1.35rem; font-weight: 800; color: #15803d; margin: 4px 0;">
                            "${currentItem.en}" ${currentItem.ipa ? `<span style="font-family: monospace; font-size: 1.05rem; color: #64748b;">${currentItem.ipa}</span>` : ''}
                        </div>
                        <button type="button" id="tb3-dict-next-btn" onclick="window.tb3NextDictQuestion()" style="background: #16a34a; color: white; border: none; padding: 12px 24px; border-radius: 10px; font-weight: 800; font-size: 1.05rem; cursor: pointer; display: flex; align-items: center; justify-content: center; gap: 8px; margin-top: 6px; box-shadow: 0 4px 12px rgba(22,163,74,0.3);">
                            <span>${tbs.dictIndex + 1 === tbs.dictQuestions.length ? 'XEM KẾT QUẢ' : 'CÂU TIẾP THEO (Enter)'}</span>
                            <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="m9 18 6-6 6 6"/></svg>
                        </button>
                    </div>
                `;
            } else {
                playTTS(currentItem.en);
                fbArea.innerHTML = `
                    <div class="tb-dict-result-box tb-dict-result-wrong">
                        <div style="font-size: 1.15rem; font-weight: 800;">
                            ❌ Chưa chính xác!
                        </div>
                        <div style="font-size: 1.05rem; margin-top: 4px;">
                            Bạn đã gõ: <strong style="color: #b91c1c; text-decoration: line-through;">${userInput || '(Chưa nhập)'}</strong>
                        </div>
                        <div style="font-size: 1.1rem; margin-top: 4px; display: flex; align-items: center; gap: 8px; flex-wrap: wrap;">
                            Đáp án đúng: <strong style="color: #166534; font-size: 1.35rem; background: #dcfce7; padding: 2px 8px; border-radius: 6px;">${currentItem.en}</strong>
                            ${currentItem.ipa ? `<span style="font-family: monospace; font-size: 1rem; color: #64748b;">${currentItem.ipa}</span>` : ''}
                            <button type="button" onclick="playTTS('${currentItem.en.replace(/'/g, "\'")}', event)" style="background: white; border: 1px solid #cbd5e1; border-radius: 8px; padding: 4px 8px; cursor: pointer;">🔊</button>
                        </div>
                        <div style="display: flex; gap: 10px; margin-top: 10px; flex-wrap: wrap;">
                            <button type="button" onclick="window.tb3RetryCurrentDictQuestion()" style="background: #ffffff; color: #b91c1c; border: 1.5px solid #fca5a5; padding: 10px 18px; border-radius: 8px; font-weight: 800; font-size: 0.95rem; cursor: pointer;">
                                🔄 Gõ lại từ này
                            </button>
                            <button type="button" id="tb3-dict-next-btn" onclick="window.tb3NextDictQuestion()" style="background: var(--accent-strong); color: white; border: none; padding: 10px 22px; border-radius: 8px; font-weight: 800; font-size: 0.95rem; cursor: pointer; display: flex; align-items: center; gap: 6px;">
                                <span>${tbs.dictIndex + 1 === tbs.dictQuestions.length ? 'XEM KẾT QUẢ' : 'CÂU TIẾP THEO (Enter)'}</span>
                                <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="m9 18 6-6 6 6"/></svg>
                            </button>
                        </div>
                    </div>
                `;
            }
            fbArea.style.display = "block";

            setTimeout(() => {
                const nextBtn = document.getElementById("tb3-dict-next-btn");
                if (nextBtn) nextBtn.focus();
            }, 100);
        }
    };

    window.tb3SkipDictation = function() {
        const inputEl = document.getElementById("tb3-dict-input");
        if (inputEl) inputEl.value = "";
        window.tb3CheckDictation();
    };

    window.tb3RetryCurrentDictQuestion = function() {
        const tbs = window.traBaiP3State;
        tbs.dictAnswered = false;
        if (tbs.dictReview.length > 0 && tbs.dictReview[tbs.dictReview.length - 1].item.id === tbs.dictQuestions[tbs.dictIndex].id) {
            tbs.dictReview.pop();
        }
        window.tb3RenderDictationView(document.getElementById("tb3-active-workspace"));
    };

    window.tb3NextDictQuestion = function() {
        const tbs = window.traBaiP3State;
        tbs.dictAnswered = false;
        tbs.dictIndex++;
        if (tbs.dictIndex >= tbs.dictQuestions.length) {
            tbs.dictFinished = true;
        }
        window.tb3RenderDictationView(document.getElementById("tb3-active-workspace"));
    };

    window.tb3ToggleDictAutoPlay = function(checked) {
        window.traBaiP3State.dictAutoPlay = checked;
    };

    window.tb3HandleDictInputKeydown = function(e) {
        if (e.key === "Enter") {
            e.preventDefault();
            const tbs = window.traBaiP3State;
            if (!tbs.dictAnswered) {
                window.tb3CheckDictation();
            } else {
                window.tb3NextDictQuestion();
            }
        }
    };

    window.tb3RenderDictResults = function(workspace) {
        const tbs = window.traBaiP3State;
        const total = tbs.dictQuestions.length;
        const score = tbs.dictScore;
        const percent = total > 0 ? Math.round((score / total) * 100) : 0;

        let icon = "🏆";
        let message = "Xuất sắc! Bạn đã gõ chính xác gần như toàn bộ từ vựng!";
        let color = "#15803d";
        if (percent < 50) {
            icon = "💪";
            message = "Cần luyện tập thêm! Hãy nghe kỹ các âm cuối (ending sounds) và luyện lại nhé!";
            color = "#dc2626";
        } else if (percent < 80) {
            icon = "👏";
            message = "Rất tốt! Khả năng nghe và phản xạ chữ viết của bạn rất ấn tượng!";
            color = "var(--accent-ink)";
        }

        const wrongQuestions = tbs.dictReview.filter(r => !r.isCorrect);

        let reviewListHtml = '';
        tbs.dictReview.forEach((r, idx) => {
            reviewListHtml += `
                <div style="background: #ffffff; border: 1.5px solid ${r.isCorrect ? '#86efac' : '#fca5a5'}; border-radius: 12px; padding: 14px 18px; display: flex; justify-content: space-between; align-items: center; gap: 12px; flex-wrap: wrap;">
                    <div style="display: flex; flex-direction: column; gap: 4px;">
                        <div style="font-weight: 700; color: #0f172a; font-size: 1.05rem;">
                            Câu ${idx + 1}: "${r.item.vi}"
                        </div>
                        <div style="font-size: 0.95rem; color: #166534; font-weight: 600; display: flex; align-items: center; gap: 6px;">
                            ✔ Từ chuẩn: <strong>${r.item.en}</strong>
                            ${r.item.ipa ? `<span style="font-family: monospace; font-size: 0.9rem; color: #64748b;">${r.item.ipa}</span>` : ''}
                        </div>
                        ${!r.isCorrect ? `
                            <div style="font-size: 0.9rem; color: #dc2626;">
                                ✖ Bạn đã gõ: ${r.userInput || '(Bỏ qua)'}
                            </div>
                        ` : ''}
                    </div>
                    <button type="button" onclick="playTTS('${r.item.en.replace(/'/g, "\'")}', event)" style="background: #f8fafc; border: 1px solid #cbd5e1; border-radius: 8px; padding: 6px 12px; font-weight: 700; color: #0284c7; cursor: pointer; display: inline-flex; align-items: center; gap: 4px;">
                        🔊 Nghe
                    </button>
                </div>
            `;
        });

        workspace.innerHTML = `
            <div style="max-width: 720px; margin: 0 auto; display: flex; flex-direction: column; gap: 24px;">
                <div style="background: #ffffff; border: 1.5px solid #e2e8f0; border-radius: 20px; padding: 36px 30px; text-align: center; box-shadow: 0 8px 30px rgba(0,0,0,0.06);">
                    <div style="font-size: 3.5rem; margin-bottom: 8px;">${icon}</div>
                    <h2 style="font-size: 1.8rem; font-weight: 800; color: #0f172a; margin-bottom: 8px;">KẾT QUẢ NGHE & GÕ CHỮ</h2>
                    <div style="font-size: 2.8rem; font-weight: 900; color: ${color}; line-height: 1.2; margin-bottom: 8px;">
                        ${score} / ${total}
                    </div>
                    <div style="font-size: 1.15rem; font-weight: 700; color: #475569; margin-bottom: 12px;">
                        Độ chính xác: <strong>${percent}%</strong>
                    </div>
                    <p style="color: #64748b; font-size: 1.05rem; max-width: 480px; margin: 0 auto 24px auto;">
                        ${message}
                    </p>

                    <div style="display: flex; justify-content: center; gap: 14px; flex-wrap: wrap;">
                        <button type="button" onclick="window.tb3StartDictation()" style="background: #0284c7; color: white; border: none; padding: 12px 24px; border-radius: 10px; font-weight: 800; font-size: 0.98rem; cursor: pointer; display: inline-flex; align-items: center; gap: 8px;">
                            🔄 Luyện lại toàn bộ đề mới
                        </button>
                        ${wrongQuestions.length > 0 ? `
                        <button type="button" onclick="window.tb3RetryWrongDictation()" style="background: #fee2e2; color: #b91c1c; border: 1.5px solid #fca5a5; padding: 12px 22px; border-radius: 10px; font-weight: 800; font-size: 0.98rem; cursor: pointer; display: inline-flex; align-items: center; gap: 8px;">
                            🎯 Luyện lại ${wrongQuestions.length} từ đã gõ sai
                        </button>
                        ` : ''}
                        <button type="button" onclick="window.tb3SetMode('quiz')" style="background: #f1f5f9; color: #334155; border: 1.5px solid #cbd5e1; padding: 12px 22px; border-radius: 10px; font-weight: 800; font-size: 0.98rem; cursor: pointer;">
                            ⚡ Sang Trắc nghiệm phản xạ
                        </button>
                    </div>
                </div>

                <div style="display: flex; flex-direction: column; gap: 10px;">
                    <div style="font-size: 1.1rem; font-weight: 800; color: #334155; padding-left: 4px;">
                        CHI TIẾT BÀI LÀM:
                    </div>
                    ${reviewListHtml}
                </div>
            </div>
        `;
    };

    window.tb3RetryWrongDictation = function() {
        const tbs = window.traBaiP3State;
        const wrongItems = tbs.dictReview.filter(r => !r.isCorrect).map(r => r.item);
        if (wrongItems.length > 0) {
            window.tb3StartDictation(wrongItems);
        }
    };

    // ================= LIST MODE =================
    window.tb3RenderListView = function(workspace) {
        const items = getTraBaiP3FilteredItems();
        const tbs = window.traBaiP3State;

        const categories = Array.from(new Set(items.map(d => d.category)));

        workspace.innerHTML = `
            <div style="display: flex; flex-direction: column; gap: 16px;">
                <!-- Filter & Search Bar -->
                <div style="background: #ffffff; border: 1.5px solid #e2e8f0; border-radius: 14px; padding: 16px 20px; display: flex; gap: 14px; flex-wrap: wrap; align-items: center; justify-content: space-between; box-shadow: 0 2px 8px rgba(0,0,0,0.03);">
                    <div style="flex: 1; min-width: 240px; position: relative;">
                        <input type="text" id="tb3-list-search" placeholder="🔍 Tìm kiếm từ vựng trong dạng này..." value="${tbs.searchQuery || ''}" oninput="window.tb3FilterList(this.value)" style="width: 100%; padding: 10px 14px; border-radius: 8px; border: 1.5px solid #cbd5e1; font-size: 0.95rem; outline: none;">
                    </div>
                    <div style="display: flex; gap: 10px; align-items: center; flex-wrap: wrap;">
                        <select id="tb3-list-cat-select" onchange="window.tb3FilterListCat(this.value)" style="padding: 10px 14px; border-radius: 8px; border: 1.5px solid #cbd5e1; font-size: 0.95rem; font-weight: 600; color: #334155; outline: none; background: white;">
                            <option value="all" ${tbs.categoryFilter === 'all' ? 'selected' : ''}>Tất cả chủ đề (${categories.length})</option>
                            ${categories.map(c => `<option value="${c}" ${tbs.categoryFilter === c ? 'selected' : ''}>${c}</option>`).join('')}
                        </select>

                        <select id="tb3-list-status-select" onchange="window.tb3FilterListStatus(this.value)" style="padding: 10px 14px; border-radius: 8px; border: 1.5px solid #cbd5e1; font-size: 0.95rem; font-weight: 600; color: #334155; outline: none; background: white;">
                            <option value="all" ${(tbs.statusFilter || 'all') === 'all' ? 'selected' : ''}>Tất cả trạng thái</option>
                            <option value="learned" ${tbs.statusFilter === 'learned' ? 'selected' : ''}>Đã thuộc</option>
                            <option value="unlearned" ${tbs.statusFilter === 'unlearned' ? 'selected' : ''}>Chưa nhớ</option>
                        </select>
                    </div>
                </div>

                <!-- Table Container -->
                <div id="tb3-list-results-box" style="display: flex; flex-direction: column; gap: 8px;"></div>
            </div>
        `;

        window.tb3UpdateListResultsOnly();
    };

    window.tb3FilterList = function(query) {
        window.traBaiP3State.searchQuery = query.trim().toLowerCase();
        window.tb3UpdateListResultsOnly();
    };

    window.tb3FilterListCat = function(cat) {
        window.traBaiP3State.categoryFilter = cat;
        window.tb3UpdateListResultsOnly();
    };

    window.tb3FilterListStatus = function(status) {
        window.traBaiP3State.statusFilter = status;
        window.tb3UpdateListResultsOnly();
    };

    window.tb3UpdateListResultsOnly = function() {
        const box = document.getElementById("tb3-list-results-box");
        if (!box) return;

        const items = getTraBaiP3FilteredItems();
        const tbs = window.traBaiP3State;
        const q = tbs.searchQuery || '';
        const cat = tbs.categoryFilter || 'all';
        const status = tbs.statusFilter || 'all';

        let filtered = items;
        if (cat !== 'all') {
            filtered = filtered.filter(d => d.category === cat);
        }
        if (status === 'learned') {
            filtered = filtered.filter(d => tbs.learnedIds.has(d.id));
        } else if (status === 'unlearned') {
            filtered = filtered.filter(d => !tbs.learnedIds.has(d.id));
        }
        if (q) {
            filtered = filtered.filter(d => d.en.toLowerCase().includes(q) || d.vi.toLowerCase().includes(q));
        }

        if (filtered.length === 0) {
            box.innerHTML = `<div style="text-align: center; padding: 40px; color: #94a3b8; font-size: 1.05rem;">Không tìm thấy từ vựng nào phù hợp với bộ lọc hiện tại.</div>`;
            return;
        }

        let rowsHtml = '';
        filtered.forEach((item, index) => {
            const isLearned = tbs.learnedIds.has(item.id);
            rowsHtml += `
                <div class="tb-list-row" style="padding: 14px 20px; display: flex; align-items: center; justify-content: space-between; gap: 16px; flex-wrap: wrap;">
                    <div style="display: flex; align-items: center; gap: 14px; flex: 1; min-width: 280px;">
                        <span style="font-weight: 800; color: #94a3b8; font-size: 0.9rem; min-width: 32px;">#${item.id}</span>
                        <div style="display: flex; flex-direction: column; gap: 2px;">
                            <div style="display: flex; align-items: center; gap: 8px; flex-wrap: wrap;">
                                <span style="font-weight: 800; color: #0284c7; font-size: 1.15rem;">${item.en}</span>
                                ${item.ipa ? `<span style="font-family: monospace; font-size: 0.95rem; color: #64748b;">${item.ipa}</span>` : ''}
                                ${item.pos ? `<span style="font-style: italic; background: #e0f2fe; color: #0369a1; padding: 1px 6px; border-radius: 4px; font-size: 0.8rem; font-weight: 700;">(${item.pos})</span>` : ''}
                                <span onclick="playTTS('${item.en.replace(/'/g, "\'")}', event)" style="cursor: pointer; opacity: 0.6; font-size: 1.05rem;" onmouseover="this.style.opacity='1'" onmouseout="this.style.opacity='0.6'" title="Nghe phát âm">🔊</span>
                            </div>
                            <div style="color: #334155; font-size: 1.02rem; font-weight: 500;">
                                ${item.vi}
                            </div>
                        </div>
                    </div>

                    <div style="display: flex; align-items: center; gap: 10px; flex-wrap: wrap;">
                        <span style="background: #eff6ff; color: var(--accent-ink); border: 1px solid #bfdbfe; padding: 4px 10px; border-radius: 14px; font-size: 0.8rem; font-weight: 700;">
                            ${item.sectionTitle || 'Part 03'}
                        </span>
                        <span style="background: #f8fafc; color: #64748b; border: 1px solid #cbd5e1; padding: 4px 10px; border-radius: 14px; font-size: 0.8rem; font-weight: 600;">
                            ${item.category}
                        </span>
                        <button type="button" onclick="window.tb3ToggleLearnItem(${item.id}, this)" style="border: 1.5px solid ${isLearned ? '#86efac' : '#cbd5e1'}; background: ${isLearned ? '#dcfce7' : '#ffffff'}; color: ${isLearned ? '#15803d' : '#64748b'}; padding: 6px 14px; border-radius: 8px; font-size: 0.85rem; font-weight: 700; cursor: pointer; transition: all 0.2s;" title="Đánh dấu đã thuộc / chưa nhớ">
                            ${isLearned ? '✔️ Đã thuộc' : '○ Chưa nhớ'}
                        </button>
                    </div>
                </div>
            `;
        });

        box.innerHTML = rowsHtml;
    };

    window.tb3ToggleLearnItem = function(id, btnEl) {
        const tbs = window.traBaiP3State;
        if (!tbs) return;
        const isLearned = tbs.learnedIds.has(id);
        if (isLearned) {
            tbs.learnedIds.delete(id);
            btnEl.style.background = '#ffffff';
            btnEl.style.color = '#64748b';
            btnEl.style.borderColor = '#cbd5e1';
            btnEl.textContent = '○ Chưa nhớ';
        } else {
            tbs.learnedIds.add(id);
            btnEl.style.background = '#dcfce7';
            btnEl.style.color = '#15803d';
            btnEl.style.borderColor = '#86efac';
            btnEl.textContent = '✔️ Đã thuộc';
        }
        saveTraBaiP3Learned();
        window.tb3UpdateHeaderProgress();
    };

    window.tb3ChangeScope = function(newScope) {
        if (!window.traBaiP3State) return;
        window.traBaiP3State.currentSectionId = newScope;
        window.traBaiP3State.cardIndex = 0;
        window.traBaiP3State.isFlipped = false;
        window.traBaiP3State.quizQuestions = [];
        window.traBaiP3State.quizFinished = false;
        window.traBaiP3State.dictQuestions = [];
        window.traBaiP3State.dictFinished = false;
        window.tb3UpdateHeaderProgress();
        window.tb3RenderActiveMode();
    };
    // C. EXAMPLES
    function renderExamples(section) {
        examplesContentArea.innerHTML = "";
        
        if (!section.examples || section.examples.length === 0) {
            examplesContentArea.innerHTML = "<p style='color: var(--text-muted); font-weight: 700;'>Không có câu hỏi ví dụ.</p>";
            return;
        }
        
        if (section.type === "topic" || section.type === "test") {
            // Render example sets for topics
            section.examples.forEach((set, setIdx) => {
                const setWrapper = document.createElement("div");
                setWrapper.className = "practice-set-card";
                setWrapper.style.padding = "24px";
                setWrapper.style.marginBottom = "24px";
                setWrapper.style.border = "1px solid var(--border)";
                setWrapper.style.background = "rgba(255, 255, 255, 0.01)";
                
                const setHeader = document.createElement("h3");
                setHeader.style.fontSize = "1.1rem";
                setHeader.style.marginBottom = "16px";
                setHeader.style.fontWeight = "800";
                setHeader.textContent = `VÍ DỤ MINH HỌA: ĐOẠN HỘI THOẠI ${set.set_index}`;
                setWrapper.appendChild(setHeader);
                
                const audioDiv = document.createElement("div");
                setWrapper.appendChild(audioDiv);
                createAudioPlayer(set.audio, audioDiv);

                if (set.image) {
                    const imgDiv = document.createElement("div");
                    imgDiv.style.textAlign = "center";
                    imgDiv.style.marginTop = "16px";
                    imgDiv.style.marginBottom = "20px";
                    const imgSrc = set.image.startsWith("http") || set.image.startsWith("data/") || set.image.startsWith("media/")
                        ? set.image
                        : `data/graphics/part04/${set.image}`;
                    imgDiv.innerHTML = `<img src="${imgSrc}" alt="Graphic for Example ${set.set_index}" style="max-width: 100%; max-height: 450px; border-radius: 8px; border: 1px solid var(--border); box-shadow: 0 4px 12px rgba(0,0,0,0.08);" />`;
                    setWrapper.appendChild(imgDiv);
                }
                
                const qListDiv = document.createElement("div");
                setWrapper.appendChild(qListDiv);
                
                const userSelections = {};
                const submitBtn = document.createElement("button");
                submitBtn.className = "btn btn-primary";
                submitBtn.style.margin = "20px 0";
                submitBtn.style.padding = "12px 24px";
                submitBtn.style.fontWeight = "700";
                submitBtn.style.borderRadius = "0px !important";
                submitBtn.textContent = "KIỂM TRA";
                submitBtn.disabled = true;

                set.questions.forEach(q => {
                    const qCard = document.createElement("div");
                    qCard.className = "question-block";
                    qCard.style.padding = "20px";
                    qCard.style.marginTop = "16px";
                    
                    const choicesHtml = renderChoicesHtml(q, false);
                    const questionTextHtml = renderQuestionTextHtml(q, `exset-q-${q.slide_index}`, `<strong>QUESTION ${q.id}:</strong> `);
                    
                    qCard.innerHTML = `
                        ${questionTextHtml}
                        <div class="choices-stack" style="margin-top: 12px;">
                            ${choicesHtml}
                        </div>
                    `;
                    
                    qListDiv.appendChild(qCard);
                    
                    const options = qCard.querySelectorAll(".choice-option");
                    options.forEach(opt => {
                        opt.addEventListener("click", () => {
                            if (opt.classList.contains("checked-done")) {
                                const t = opt.querySelector(".c-trans");
                                if (t) t.style.display = t.style.display === "block" ? "none" : "block";
                                return;
                            }
                            
                            // Toggle translation inline on click
                            const t = opt.querySelector(".c-trans");
                            if (t) t.style.display = t.style.display === "block" ? "none" : "block";
                            
                            const key = opt.getAttribute("data-key");
                            userSelections[q.slide_index] = key;
                            
                            options.forEach(o => o.classList.remove("selected"));
                            opt.classList.add("selected");
                            
                            let allSelected = true;
                            set.questions.forEach(qi => {
                                if (!userSelections[qi.slide_index]) {
                                    allSelected = false;
                                }
                            });
                            submitBtn.disabled = !allSelected;
                        });
                    });
                });
                
                setWrapper.appendChild(submitBtn);
                
                // Aggregate explanations
                let explanationHtml = "";
                set.questions.forEach(sq => {
                    if (sq.explanation) {
                        explanationHtml += `
                            <div class="explanation-box" style="margin-bottom: 16px; padding: 14px 18px; border: 1px solid var(--border); border-left: 4px solid var(--color-blue); background: rgba(59, 130, 246, 0.015);">
                                <h5 style="color: var(--color-blue); margin: 0 0 10px 0; font-size: 0.98rem; font-weight: 700; text-transform: uppercase; letter-spacing: 0.02em;">
                                    Giải thích QUESTION ${sq.id}:
                                </h5>
                                <div class="explanation-body" style="font-size: 0.98rem; line-height: 1.65; color: var(--text-main);">
                                    ${sq.explanation}
                                </div>
                            </div>
                        `;
                    }
                });
                
                const transcriptHtml = renderTranscriptHtml(set.transcript, set.vietnamese_transcript, set.audio);
                const scriptCard = document.createElement("div");
                scriptCard.innerHTML = renderScriptCardHtml(`exset-${set.set_index}`, transcriptHtml, explanationHtml);
                const innerScriptCard = scriptCard.firstElementChild;
                innerScriptCard.classList.add("hidden");
                
                setWrapper.appendChild(innerScriptCard);
                hookScriptCardToggler(`exset-${set.set_index}`);
                
                submitBtn.addEventListener("click", () => {
                    let setCorrectCount = 0;
                    set.questions.forEach(q => {
                        const key = userSelections[q.slide_index];
                        const qOptions = qListDiv.querySelectorAll(`.choice-option[data-q-slide="${q.slide_index}"]`);
                        qOptions.forEach(o => {
                            const oKey = o.getAttribute("data-key");
                            o.classList.remove("selected");
                            o.classList.add("checked-done");
                            if (oKey === q.answer) {
                                o.classList.add("correct");
                            } else if (oKey === key) {
                                o.classList.add("incorrect");
                            }
                        });
                        if (key === q.answer) {
                            spawnConfetti(25);
                            setCorrectCount++;
                        }
                    });
                    if (setCorrectCount >= 2) {
                        SoundEffects.playCorrect();
                    } else {
                        SoundEffects.playWrong();
                    }
                    innerScriptCard.classList.remove("hidden");
                    submitBtn.style.display = "none";
                });
                
                examplesContentArea.appendChild(setWrapper);
            });
        } else {
            // Render single examples for subsections
            section.examples.forEach((ex, exIdx) => {
                const wrapper = document.createElement("div");
                wrapper.className = "question-wrapper-group";
                wrapper.style.marginBottom = "24px";
                
                const audioDiv = document.createElement("div");
                wrapper.appendChild(audioDiv);
                createAudioPlayer(ex.audio, audioDiv);
                
                const qCard = document.createElement("div");
                qCard.className = "question-block";
                qCard.style.padding = "24px";
                
                const choicesHtml = renderChoicesHtml(ex, false);
                const questionTextHtml = renderQuestionTextHtml(ex, `ex-single-${ex.slide_index}`, `<strong><span style="color: #FF0000;">EXAMPLE ${String(exIdx + 1).padStart(2, "0")}</span></strong><br>`);
                
                let explanationHtml = "";
                if (ex.explanation) {
                    explanationHtml = `
                        <div class="explanation-box" style="margin-bottom: 16px; padding: 14px 18px; border: 1px solid var(--border); border-left: 4px solid var(--color-blue); background: rgba(59, 130, 246, 0.015);">
                            <h5 style="color: var(--color-blue); margin: 0 0 10px 0; font-size: 0.98rem; font-weight: 700; text-transform: uppercase; letter-spacing: 0.02em;">
                                GIẢI THÍCH ĐÁP ÁN:
                            </h5>
                            <div class="explanation-body" style="font-size: 0.98rem; line-height: 1.65; color: var(--text-main);">
                                ${ex.explanation}
                            </div>
                        </div>
                    `;
                }
                
                const transcriptHtml = renderTranscriptHtml(ex.transcript, ex.vietnamese_transcript, ex.audio);
                
                qCard.innerHTML = `
                    ${questionTextHtml}
                    <div class="choices-stack" style="margin-top: 16px;">
                        ${choicesHtml}
                    </div>
                    <div style="margin-top: 16px; text-align: right;">
                        <button class="btn btn-primary" id="btn-check-ex-${ex.slide_index}" style="padding: 10px 20px; font-weight: 700;" disabled>KIỂM TRA</button>
                    </div>
                    ${renderScriptCardHtml(`ex-${ex.slide_index}`, transcriptHtml, explanationHtml)}
                `;
                
                wrapper.appendChild(qCard);
                examplesContentArea.appendChild(wrapper);
                hookScriptCardToggler(`ex-${ex.slide_index}`);
                
                const checkBtn = qCard.querySelector(`#btn-check-ex-${ex.slide_index}`);
                const options = qCard.querySelectorAll(".choice-option");
                let selectedKey = null;

                options.forEach(opt => {
                    opt.addEventListener("click", () => {
                        if (opt.classList.contains("checked-done")) {
                            const t = opt.querySelector(".c-trans");
                            if (t) t.style.display = t.style.display === "block" ? "none" : "block";
                            return;
                        }
                        
                        // Toggle option translation inline on click
                        const t = opt.querySelector(".c-trans");
                        if (t) t.style.display = t.style.display === "block" ? "none" : "block";
                        
                        selectedKey = opt.getAttribute("data-key");
                        options.forEach(o => o.classList.remove("selected"));
                        opt.classList.add("selected");
                        checkBtn.disabled = false;
                    });
                });

                checkBtn.addEventListener("click", () => {
                    options.forEach(o => {
                        const oKey = o.getAttribute("data-key");
                        o.classList.remove("selected");
                        o.classList.add("checked-done");
                        if (oKey === ex.answer) {
                            o.classList.add("correct");
                        } else if (oKey === selectedKey) {
                            o.classList.add("incorrect");
                        }
                    });
                    if (selectedKey === ex.answer) {
                        spawnConfetti(35);
                        SoundEffects.playCorrect();
                    } else {
                        SoundEffects.playWrong();
                    }
                    // Auto-reveal translations and expand explanation/transcript
                    qCard.querySelectorAll(".c-trans").forEach(t => t.style.display = "block");
                    const qTrans = qCard.querySelector(".q-trans");
                    if (qTrans) qTrans.style.display = "block";
                    const scriptCardElement = qCard.querySelector(`#reveal-card-ex-${ex.slide_index}`);
                    if (scriptCardElement) {
                        scriptCardElement.classList.remove("hidden");
                        const revContent = scriptCardElement.querySelector(".reveal-content");
                        if (revContent) revContent.classList.add("open");
                        const svg = scriptCardElement.querySelector(".reveal-header svg");
                        if (svg) svg.outerHTML = icons.chevronUp;
                    }
                    checkBtn.style.display = "none";
                });
            });
        }
    }
    
    // D. PRACTICE EXERCISES
    function renderPractice(section) {
        practiceContentArea.innerHTML = "";
        
        if (section.type === "subsection" || section.type === "overview" || section.type === "tips") {
            renderPracticeQuestions(section.practice, section);
        } else if (section.type === "topic" || section.type === "test") {
            renderPracticeSets(section.practice_sets, section);
        }
    }
    
    function renderPracticeQuestions(questions, section) {
        if (!questions || questions.length === 0) {
            practiceContentArea.innerHTML = "<p style='color: var(--text-muted); font-weight: 700;'>Bài tập đang được cập nhật.</p>";
            return;
        }

        // Initialize quiz state if needed
        if (!state.quiz.questions || state.quiz.sectionId !== section.id) {
            state.quiz = {
                sectionId: section.id,
                questions: questions,
                currentIdx: 0,
                score: 0,
                reviewMode: false,
                answers: {}
            };
        }

        if (state.quiz.reviewMode) {
            renderPracticeQuestionsReview(questions, section);
            return;
        }

        const currentIdx = state.quiz.currentIdx;
        
        if (currentIdx >= questions.length) {
            renderPracticeQuestionsSummary(questions, section);
            return;
        }

        const q = questions[currentIdx];
        practiceContentArea.innerHTML = "";

        // Progress Header
        const progressHeader = document.createElement("div");
        progressHeader.className = "quiz-progress-header";
        progressHeader.style.display = "flex";
        progressHeader.style.justifyContent = "space-between";
        progressHeader.style.alignItems = "center";
        progressHeader.style.marginBottom = "20px";
        progressHeader.style.padding = "14px 20px";
        progressHeader.style.background = "rgba(255, 255, 255, 0.015)";
        progressHeader.style.border = "1px solid var(--border)";
        
        const progressText = document.createElement("span");
        progressText.style.fontWeight = "700";
        progressText.style.fontSize = "0.9rem";
        progressText.style.color = "var(--text-main)";
        progressText.textContent = `CÂU HỎI ${currentIdx + 1} / ${questions.length}`;
        
        const scoreText = document.createElement("span");
        scoreText.className = "score-text-display";
        scoreText.style.fontWeight = "800";
        scoreText.style.fontSize = "0.95rem";
        scoreText.textContent = `ĐÚNG: ${state.quiz.score} / ${questions.length}`;
        
        progressHeader.appendChild(progressText);
        progressHeader.appendChild(scoreText);
        practiceContentArea.appendChild(progressHeader);

        // Active Question Card
        const wrapper = document.createElement("div");
        wrapper.className = "question-wrapper-group";
        wrapper.style.marginBottom = "24px";
        
        const audioDiv = document.createElement("div");
        wrapper.appendChild(audioDiv);
        createAudioPlayer(q.audio, audioDiv);
        
        const qCard = document.createElement("div");
        qCard.className = "question-block";
        qCard.style.padding = "24px";
        
        const choicesHtml = renderChoicesHtml(q, false);
        const questionTextHtml = renderQuestionTextHtml(q, `pr-${q.slide_index}`, `<strong>QUESTION:</strong> `);
        
        let explanationHtml = "";
        if (q.explanation) {
            explanationHtml = `
                <div class="explanation-box" style="margin-bottom: 16px; padding: 14px 18px; border: 1px solid var(--border); border-left: 4px solid var(--color-blue); background: rgba(59, 130, 246, 0.015);">
                    <h5 style="color: var(--color-blue); margin: 0 0 10px 0; font-size: 0.98rem; font-weight: 700; text-transform: uppercase; letter-spacing: 0.02em;">
                        GIẢI THÍCH ĐÁP ÁN:
                    </h5>
                    <div class="explanation-body" style="font-size: 0.98rem; line-height: 1.65; color: var(--text-main);">
                        ${q.explanation}
                    </div>
                </div>
            `;
        }
        const transcriptHtml = renderTranscriptHtml(q.transcript, q.vietnamese_transcript, q.audio);
        
        qCard.innerHTML = `
            ${questionTextHtml}
            <div class="choices-stack" style="margin-top: 16px;">
                ${choicesHtml}
            </div>
            ${renderScriptCardHtml(`pr-${q.slide_index}`, transcriptHtml, explanationHtml)}
            <div class="quiz-action-row" style="margin-top: 24px; display: flex; justify-content: space-between; align-items: center;">
                <button class="btn btn-primary" id="quiz-check-btn" style="padding: 12px 24px; font-weight: 700;" disabled>
                    KIỂM TRA
                </button>
                <div style="flex:1;"></div>
                <button class="btn btn-primary" id="quiz-next-btn" style="display: none; padding: 12px 24px; font-weight: 700; align-items: center; gap: 6px;">
                    CÂU TIẾP THEO <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="display:inline-block; vertical-align:middle;"><path d="M5 12h14M12 5l7 7-7 7"/></svg>
                </button>
            </div>
        `;
        
        wrapper.appendChild(qCard);
        practiceContentArea.appendChild(wrapper);
        hookScriptCardToggler(`pr-${q.slide_index}`);
        
        const checkBtn = qCard.querySelector("#quiz-check-btn");
        const nextBtn = qCard.querySelector("#quiz-next-btn");
        const options = qCard.querySelectorAll(".choice-option");
        let selectedKey = null;
        
        options.forEach(opt => {
            opt.addEventListener("click", () => {
                if (opt.classList.contains("checked-done")) {
                    const t = opt.querySelector(".c-trans");
                    if (t) t.style.display = t.style.display === "block" ? "none" : "block";
                    return;
                }
                
                // Toggle option translation inline on click
                const t = opt.querySelector(".c-trans");
                if (t) t.style.display = t.style.display === "block" ? "none" : "block";
                
                selectedKey = opt.getAttribute("data-key");
                options.forEach(o => o.classList.remove("selected"));
                opt.classList.add("selected");
                checkBtn.disabled = false;
            });
        });
        
        checkBtn.addEventListener("click", () => {
            state.quiz.answers[q.slide_index] = selectedKey;
            
            options.forEach(o => {
                const oKey = o.getAttribute("data-key");
                o.classList.remove("selected");
                o.classList.add("checked-done");
                if (oKey === q.answer) {
                    o.classList.add("correct");
                } else if (oKey === selectedKey) {
                    o.classList.add("incorrect");
                }
            });
            
            markQuestionAnswered(q.slide_index);
            
            const isCorrect = selectedKey === q.answer;
            if (isCorrect) {
                state.quiz.score++;
                scoreText.textContent = `ĐÚNG: ${state.quiz.score} / ${questions.length}`;
                spawnConfetti(35);
                SoundEffects.playCorrect();
            } else {
                SoundEffects.playWrong();
            }
            
            // Auto-reveal translations and expand explanation/transcript
            qCard.querySelectorAll(".c-trans").forEach(t => t.style.display = "block");
            const qTrans = qCard.querySelector(".q-trans");
            if (qTrans) qTrans.style.display = "block";
            const scriptCardElement = qCard.querySelector(`#reveal-card-pr-${q.slide_index}`);
            if (scriptCardElement) {
                scriptCardElement.classList.remove("hidden");
                const revContent = scriptCardElement.querySelector(".reveal-content");
                if (revContent) revContent.classList.add("open");
                const svg = scriptCardElement.querySelector(".reveal-header svg");
                if (svg) svg.outerHTML = icons.chevronUp;
            }
            
            // Submit to Google Forms background
            const studentName = localStorage.getItem("studentName") || "Ẩn danh";
            submitToGoogleForm(studentName, `${section.title} - Câu ${currentIdx + 1}`, "Luyện tập (Câu)", isCorrect ? 1 : 0, 1);
            
            checkBtn.style.display = "none";
            nextBtn.style.display = "flex";
        });
        
        nextBtn.addEventListener("click", () => {
            state.quiz.currentIdx++;
            renderPracticeQuestions(questions, section);
        });
    }

    function renderPracticeQuestionsSummary(questions, section) {
        practiceContentArea.innerHTML = "";
        
        const score = state.quiz.score;
        const total = questions.length;
        
        let msg = "";
        if (score === total) {
            msg = "QUÁ XUẤT SẮC! Bạn đã trả lời đúng toàn bộ câu hỏi. Hãy tiếp tục phát huy phong độ này nhé!";
            let count = 0;
            const interval = setInterval(() => {
                spawnConfetti(45, true); // Gold only
                count++;
                if (count > 5) clearInterval(interval);
            }, 400);
        } else if (score >= total * 0.7) {
            msg = "RẤT TỐT! Kỹ năng nghe của bạn khá vững vàng. Hãy xem lại các câu sai để rút kinh nghiệm nhé.";
            spawnConfetti(50);
        } else {
            msg = "CỐ GẮNG LÊN! Bạn cần luyện tập thêm. Hãy dành thời gian xem lại transcript và từ vựng của dạng bài này.";
        }
        
        const summaryCard = document.createElement("div");
        summaryCard.className = "quiz-summary-card";
        summaryCard.style.textAlign = "center";
        summaryCard.style.padding = "48px 40px";
        summaryCard.style.border = "1px solid var(--border)";
        summaryCard.style.background = "rgba(255, 255, 255, 0.015)";
        
        summaryCard.innerHTML = `
            <div style="font-size: 3.5rem; color: var(--color-gold); margin-bottom: 20px;">🏆</div>
            <h3 style="font-size: 1.6rem; margin-bottom: 12px; font-weight: 800; text-transform: uppercase;">KẾT QUẢ BÀI TẬP</h3>
            <div style="font-size: 2.8rem; font-weight: 800; color: var(--color-blue); margin-bottom: 16px;">
                ${score} / ${total}
            </div>
            <p style="color: var(--text-muted); font-size: 1.05rem; margin-bottom: 36px; line-height: 1.7; max-width: 500px; margin-left: auto; margin-right: auto;">${msg}</p>
            <div style="display: flex; gap: 16px; justify-content: center; flex-wrap: wrap;">
                <button class="btn btn-primary" id="btn-quiz-retry" style="padding: 12px 24px; font-weight: 700;">LÀM LẠI BÀI TẬP</button>
                <button class="btn btn-secondary" id="btn-quiz-review" style="padding: 12px 24px; font-weight: 700;">XEM LẠI ĐÁP ÁN</button>
            </div>
        `;
        
        practiceContentArea.appendChild(summaryCard);
        
        document.getElementById("btn-quiz-retry").addEventListener("click", () => {
            state.quiz = {
                sectionId: section.id,
                questions: questions,
                currentIdx: 0,
                score: 0,
                reviewMode: false,
                answers: {}
            };
            // Clear progress
            questions.forEach(q => {
                delete state.answeredQuestions[q.slide_index];
            });
            updateRouteProgress();
            try {
                localStorage.setItem("toeic_answered_questions", JSON.stringify(state.answeredQuestions));
            } catch (e) {}
            
            renderPracticeQuestions(questions, section);
        });
        
        document.getElementById("btn-quiz-review").addEventListener("click", () => {
            state.quiz.reviewMode = true;
            renderPracticeQuestions(questions, section);
        });
    }

    function renderPracticeQuestionsReview(questions, section) {
        practiceContentArea.innerHTML = "";
        
        // Review Header
        const reviewHeader = document.createElement("div");
        reviewHeader.className = "quiz-progress-header";
        reviewHeader.style.display = "flex";
        reviewHeader.style.justifyContent = "space-between";
        reviewHeader.style.alignItems = "center";
        reviewHeader.style.marginBottom = "24px";
        reviewHeader.style.padding = "14px 20px";
        reviewHeader.style.background = "rgba(255, 255, 255, 0.015)";
        reviewHeader.style.border = "1px solid var(--border)";
        
        const reviewTitle = document.createElement("span");
        reviewTitle.style.fontWeight = "700";
        reviewTitle.style.fontSize = "0.9rem";
        reviewTitle.textContent = "XEM LẠI ĐÁP ÁN & TRANSCRIPT";
        
        const backBtn = document.createElement("button");
        backBtn.className = "mini-btn";
        backBtn.style.padding = "6px 12px";
        backBtn.textContent = "QUAY LẠI TỔNG KẾT";
        backBtn.style.borderRadius = "0px !important";
        backBtn.addEventListener("click", () => {
            state.quiz.currentIdx = questions.length; // triggers summary view
            renderPracticeQuestions(questions, section);
        });
        
        reviewHeader.appendChild(reviewTitle);
        reviewHeader.appendChild(backBtn);
        practiceContentArea.appendChild(reviewHeader);

        // List all questions
        questions.forEach((q, idx) => {
            const wrapper = document.createElement("div");
            wrapper.className = "question-wrapper-group";
            wrapper.style.marginBottom = "28px";
            
            const audioDiv = document.createElement("div");
            wrapper.appendChild(audioDiv);
            createAudioPlayer(q.audio, audioDiv);
            
            const qCard = document.createElement("div");
            qCard.className = "question-block";
            qCard.style.padding = "24px";
            
            const userAnswer = state.quiz.answers[q.slide_index];
            const choicesHtml = renderChoicesHtml(q, true, userAnswer);
            
            let badgeText = userAnswer === q.answer ? 
                `<span style="color: var(--success); margin-left: 10px; font-size: 0.9rem; font-weight: 700;">✔️ ĐÚNG</span>` : 
                `<span style="color: var(--danger); margin-left: 10px; font-size: 0.85rem; font-weight: 700;">❌ SAI (Chọn ${userAnswer || "Trống"})</span>`;
            
            const questionTextHtml = renderQuestionTextHtml(q, `rev-q-${q.slide_index}`, `<strong>QUESTION ${idx + 1}:</strong> `);
            
            let explanationHtml = "";
            if (q.explanation) {
                explanationHtml = `
                    <div class="explanation-box" style="margin-bottom: 16px; padding: 14px 18px; border: 1px solid var(--border); border-left: 4px solid var(--color-blue); background: rgba(59, 130, 246, 0.015);">
                        <h5 style="color: var(--color-blue); margin: 0 0 10px 0; font-size: 0.98rem; font-weight: 700; text-transform: uppercase; letter-spacing: 0.02em;">
                            GIẢI THÍCH ĐÁP ÁN:
                        </h5>
                        <div class="explanation-body" style="font-size: 0.98rem; line-height: 1.65; color: var(--text-main);">
                            ${q.explanation}
                        </div>
                    </div>
                `;
            }
            const transcriptHtml = renderTranscriptHtml(q.transcript, q.vietnamese_transcript, q.audio);
            
            qCard.innerHTML = `
                <div style="display:flex; align-items:center; justify-content:space-between; flex-wrap:wrap; gap:10px; margin-bottom: 10px; width:100%;">
                    <div style="flex:1;">${questionTextHtml}</div>
                    <div>${badgeText}</div>
                </div>
                <div class="choices-stack" style="margin-top: 16px;">
                    ${choicesHtml}
                </div>
                ${renderScriptCardHtml(`rev-${q.slide_index}`, transcriptHtml, explanationHtml)}
            `;
            
            wrapper.appendChild(qCard);
            practiceContentArea.appendChild(wrapper);
            
            const revCard = qCard.querySelector(`.reveal-script-card`);
            if (revCard) revCard.classList.remove("hidden");
            hookScriptCardToggler(`rev-${q.slide_index}`);
        });
    }

    // E. PRACTICE SETS (FOR ETS TESTS & DIALOGUE SETS IN PART 03)

    function renderPracticeSets(sets, section) {
        if (!practiceContentArea) return;
        
        if (!sets || sets.length === 0) {
            practiceContentArea.innerHTML = "<p style='color: var(--text-muted); font-weight: 700; padding: 20px;'>Bài tập đang được cập nhật.</p>";
            return;
        }

        // Initialize set quiz state if needed
        if (!state.setQuiz.sets || state.setQuiz.sectionId !== section.id) {
            state.setQuiz = {
                sectionId: section.id,
                sets: sets,
                currentIdx: 0,
                completedSets: {}, // set_index -> score
                reviewMode: false,
                answers: {} // slide_index -> chosen option letter
            };
        }

        if (state.setQuiz.reviewMode) {
            renderPracticeSetsReview(sets, section);
            return;
        }

        const currentIdx = state.setQuiz.currentIdx;
        
        if (currentIdx >= sets.length) {
            renderPracticeSetsSummary(sets, section);
            return;
        }

        const set = sets[currentIdx];
        practiceContentArea.innerHTML = "";
        practiceContentArea.style.maxWidth = "1000px";
        practiceContentArea.style.margin = "0 auto";

        // Progress Header
        const progressHeader = document.createElement("div");
        progressHeader.className = "quiz-progress-header";
        progressHeader.style.display = "flex";
        progressHeader.style.justifyContent = "space-between";
        progressHeader.style.alignItems = "center";
        progressHeader.style.marginBottom = "20px";
        progressHeader.style.padding = "14px 20px";
        progressHeader.style.background = "rgba(255, 255, 255, 0.015)";
        progressHeader.style.border = "1px solid var(--border)";
        
        const progressText = document.createElement("span");
        progressText.style.fontWeight = "700";
        progressText.style.fontSize = "0.9rem";
        progressText.textContent = `ĐOẠN HỘI THOẠI ${currentIdx + 1} / ${sets.length}`;
        
        const completedCount = Object.keys(state.setQuiz.completedSets).length;
        const progressScore = document.createElement("span");
        progressScore.style.fontWeight = "800";
        progressScore.style.fontSize = "0.95rem";
        progressScore.style.color = "var(--color-blue)";
        progressScore.textContent = `HOÀN THÀNH: ${completedCount} / ${sets.length}`;
        
        progressHeader.appendChild(progressText);
        progressHeader.appendChild(progressScore);
        practiceContentArea.appendChild(progressHeader);

        // Navigator Row
        const navigatorRow = document.createElement("div");
        navigatorRow.className = "quiz-navigator-row";
        navigatorRow.style.display = "flex";
        navigatorRow.style.flexWrap = "wrap";
        navigatorRow.style.gap = "8px";
        navigatorRow.style.marginBottom = "20px";
        navigatorRow.style.justifyContent = "center";
        
        sets.forEach((s, idx) => {
            const navBtn = document.createElement("button");
            navBtn.style.padding = "8px 14px";
            navBtn.style.fontSize = "0.85rem";
            navBtn.style.fontWeight = "700";
            navBtn.style.border = "1px solid var(--border)";
            navBtn.style.cursor = "pointer";
            navBtn.style.minWidth = "36px";
            navBtn.style.borderRadius = "0px";
            navBtn.style.transition = "all 0.2s ease";
            
            navBtn.textContent = idx + 1;
            
            const isCompleted = state.setQuiz.completedSets[s.set_index] !== undefined;
            
            if (idx === currentIdx) {
                navBtn.style.background = "var(--color-blue)";
                navBtn.style.color = "white";
                navBtn.style.borderColor = "var(--color-blue)";
            } else if (isCompleted) {
                navBtn.style.background = "rgba(16, 185, 129, 0.15)";
                navBtn.style.color = "#10b981";
                navBtn.style.borderColor = "#10b981";
            } else {
                navBtn.style.background = "transparent";
                navBtn.style.color = "var(--text-main)";
            }
            
            navBtn.addEventListener("click", () => {
                state.setQuiz.currentIdx = idx;
                renderPracticeSets(sets, section);
            });
            
            navigatorRow.appendChild(navBtn);
        });
        
        practiceContentArea.appendChild(navigatorRow);

        // Set Card Wrapper
        const setWrapper = document.createElement("div");
        setWrapper.className = "practice-set-card";
        setWrapper.style.padding = "24px";
        setWrapper.style.border = "1px solid var(--border)";
        setWrapper.style.background = "rgba(255, 255, 255, 0.01)";
        
        const setHeader = document.createElement("h3");
        setHeader.style.fontSize = "1.1rem";
        setHeader.style.marginBottom = "16px";
        setHeader.style.fontWeight = "800";
        setHeader.textContent = `LUYỆN TẬP ĐOẠN HỘI THOẠI ${set.set_index}`;
        setWrapper.appendChild(setHeader);
        
        const audioDiv = document.createElement("div");
        setWrapper.appendChild(audioDiv);
        createAudioPlayer(set.audio, audioDiv);
        
        if (set.image) {
            const imgDiv = document.createElement("div");
            imgDiv.style.textAlign = "center";
            imgDiv.style.marginTop = "20px";
            imgDiv.style.marginBottom = "20px";
            const imgSrc = set.image.startsWith("http") || set.image.startsWith("data/") || set.image.startsWith("media/")
                ? set.image
                : (set.image.startsWith("Slide") ? `data/graphics/${set.image}` : `media/${set.image}`);
            imgDiv.innerHTML = `<img src="${imgSrc}" alt="Graphic for Set ${set.set_index}" style="max-width: 100%; max-height: 420px; object-fit: contain; border-radius: 10px; border: 1.5px solid var(--border); box-shadow: 0 4px 16px rgba(0,0,0,0.08); background: #ffffff; padding: 6px;">`;
            setWrapper.appendChild(imgDiv);
        }
        
        const qListDiv = document.createElement("div");
        setWrapper.appendChild(qListDiv);
        
        const userSelections = {};
        const setAlreadySubmitted = state.setQuiz.completedSets[set.set_index] !== undefined;

        set.questions.forEach(q => {
            const qCard = document.createElement("div");
            qCard.className = "question-block";
            qCard.style.padding = "20px";
            qCard.style.marginTop = "16px";
            
            const savedAns = state.setQuiz.answers[q.slide_index];
            const choicesHtml = renderChoicesHtml(q, setAlreadySubmitted, savedAns);
            const questionTextHtml = renderQuestionTextHtml(q, `set-q-${q.slide_index}`, `<strong>QUESTION ${q.id}:</strong> `);
            
            qCard.innerHTML = `
                ${questionTextHtml}
                <div class="choices-stack" style="margin-top: 12px;">
                    ${choicesHtml}
                </div>
            `;
            
            qListDiv.appendChild(qCard);
            
            if (!setAlreadySubmitted) {
                const options = qCard.querySelectorAll(".choice-option");
                options.forEach(opt => {
                    opt.addEventListener("click", () => {
                        // Toggle option translation inline on click
                        const t = opt.querySelector(".c-trans");
                        if (t) t.style.display = t.style.display === "block" ? "none" : "block";
                        
                        const key = opt.getAttribute("data-key");
                        userSelections[q.slide_index] = key;
                        state.setQuiz.answers[q.slide_index] = key;
                        
                        options.forEach(o => o.classList.remove("selected"));
                        opt.classList.add("selected");
                        
                        // Enable submit button only if all questions answered
                        let allSelected = true;
                        set.questions.forEach(qi => {
                            if (!userSelections[qi.slide_index]) {
                                allSelected = false;
                            }
                        });
                        
                        if (allSelected) {
                            submitBtn.disabled = false;
                        }
                    });
                });
            }
        });
        
        const submitRow = document.createElement("div");
        submitRow.className = "submit-row";
        submitRow.style.marginTop = "24px";
        submitRow.style.display = "flex";
        submitRow.style.justifyContent = "space-between";
        submitRow.style.alignItems = "center";
        submitRow.style.gap = "12px";
        
        // Left Column: Quay lại button
        const leftCol = document.createElement("div");
        leftCol.style.flex = "1";
        leftCol.style.textAlign = "left";
        if (currentIdx > 0) {
            const prevBtn = document.createElement("button");
            prevBtn.className = "action-btn btn-secondary";
            prevBtn.style.padding = "12px 20px";
            prevBtn.style.background = "transparent";
            prevBtn.style.border = "1px solid var(--border)";
            prevBtn.style.color = "var(--text-main)";
            prevBtn.style.cursor = "pointer";
            prevBtn.style.borderRadius = "0px";
            prevBtn.innerHTML = `&larr; QUAY LẠI`;
            prevBtn.addEventListener("click", () => {
                state.setQuiz.currentIdx--;
                renderPracticeSets(sets, section);
            });
            leftCol.appendChild(prevBtn);
        }
        submitRow.appendChild(leftCol);
        
        // Center Column: Submit button or result score
        const centerCol = document.createElement("div");
        centerCol.style.flex = "2";
        centerCol.style.display = "flex";
        centerCol.style.justifyContent = "center";
        centerCol.style.alignItems = "center";
        centerCol.style.gap = "16px";
        
        const scoreSpan = document.createElement("span");
        scoreSpan.className = "score-display";
        scoreSpan.style.fontWeight = "800";
        scoreSpan.style.fontSize = "1.05rem";
        scoreSpan.style.color = "var(--color-blue)";
        
        const submitBtn = document.createElement("button");
        submitBtn.className = "action-btn btn-primary";
        submitBtn.style.padding = "12px 24px";
        submitBtn.textContent = "NỘP BÀI TRẢ LỜI";
        submitBtn.disabled = true;
        submitBtn.style.borderRadius = "0px !important";
        
        if (setAlreadySubmitted) {
            const score = state.setQuiz.completedSets[set.set_index];
            scoreSpan.textContent = `Kết quả: ${score} / ${set.questions.length} câu đúng`;
        }
        
        centerCol.appendChild(scoreSpan);
        if (!setAlreadySubmitted) {
            centerCol.appendChild(submitBtn);
        }
        submitRow.appendChild(centerCol);
        
        // Right Column: Next / Skip buttons
        const rightCol = document.createElement("div");
        rightCol.style.flex = "1";
        rightCol.style.textAlign = "right";
        
        const nextBtn = document.createElement("button");
        nextBtn.className = "action-btn btn-primary";
        nextBtn.style.padding = "12px 24px";
        nextBtn.innerHTML = `ĐOẠN TIẾP THEO &rarr;`;
        nextBtn.style.borderRadius = "0px !important";
        nextBtn.style.display = "none";
        
        const skipBtn = document.createElement("button");
        skipBtn.className = "action-btn btn-secondary";
        skipBtn.style.padding = "12px 20px";
        skipBtn.style.background = "transparent";
        skipBtn.style.border = "1px solid var(--border)";
        skipBtn.style.color = "var(--text-muted)";
        skipBtn.style.cursor = "pointer";
        skipBtn.style.borderRadius = "0px";
        skipBtn.innerHTML = `BỎ QUA &rarr;`;
        skipBtn.style.display = "none";
        
        skipBtn.addEventListener("click", () => {
            state.setQuiz.currentIdx++;
            renderPracticeSets(sets, section);
        });
        
        if (currentIdx < sets.length - 1) {
            rightCol.appendChild(nextBtn);
            rightCol.appendChild(skipBtn);
            
            if (setAlreadySubmitted) {
                nextBtn.style.display = "flex";
            } else {
                skipBtn.style.display = "flex";
            }
        }
        
        submitRow.appendChild(rightCol);
        setWrapper.appendChild(submitRow);
        
        // Transcript & Explanations Card
        let explanationHtml = "";
        set.questions.forEach(sq => {
            if (sq.explanation) {
                explanationHtml += `
                    <div class="explanation-box" style="margin-bottom: 16px; padding: 14px 18px; border: 1px solid var(--border); border-left: 4px solid var(--color-blue); background: rgba(59, 130, 246, 0.015);">
                        <h5 style="color: var(--color-blue); margin: 0 0 10px 0; font-size: 0.98rem; font-weight: 700; text-transform: uppercase; letter-spacing: 0.02em;">
                            Giải thích QUESTION ${sq.id}:
                        </h5>
                        <div class="explanation-body" style="font-size: 0.98rem; line-height: 1.65; color: var(--text-main);">
                            ${sq.explanation}
                        </div>
                    </div>
                `;
            }
        });
        
        // Add vocabulary items if available
        let allVocab = [];
        set.questions.forEach(sq => {
            if (sq.vocabulary && sq.vocabulary.length > 0) {
                allVocab = allVocab.concat(sq.vocabulary);
            }
        });
        if (allVocab.length > 0) {
            let vocabItems = allVocab.map(v => `
                <div style="margin-bottom: 8px; font-size: 1.05rem;">
                    <span style="font-weight: 700; color: #0284c7;">${v.pos === 'v' && v.base && v.gerund && v.base !== v.gerund ? `${v.base} ➔ ${v.gerund}` : v.en}</span> 
                    <span style="color: #64748b; font-size: 0.9em; font-family: monospace;">${v.ipa}</span>
                    <span style="color: #a855f7; font-size: 0.9em; font-style: italic;">(${v.pos})</span>: 
                    <span style="color: var(--text-main);">${v.vi}</span>
                    <span onclick="playTTS(this.dataset.text, event)" data-text="${(v.pos === 'v' && v.base && v.gerund && v.base !== v.gerund ? v.base + ', ' + v.gerund : (v.base || v.en)).replace(/"/g, '&quot;')}" style="cursor: pointer; margin-left: 6px; opacity: 0.6; font-size: 1.1em;" onmouseover="this.style.opacity='1'" onmouseout="this.style.opacity='0.6'" title="Đọc từ này">🔊</span>
                </div>
            `).join('');
            explanationHtml += `
                <div class="p1-vocab-box" style="margin-top: 20px; padding: 18px 20px; border-radius: 12px; background: var(--bg-sidebar); border: 1px solid var(--border); box-shadow: inset 0 2px 4px rgba(0,0,0,0.05);">
                    <h4 style="font-weight: 800; font-size: 1.1rem; color: #10b981; margin-bottom: 15px; display: flex; align-items: center; gap: 8px; text-transform: uppercase;">
                        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H20v20H6.5a2.5 2.5 0 0 1 0-5H20"/></svg>
                        Từ vựng hữu ích
                    </h4>
                    ${vocabItems}
                </div>
            `;
        }
        
        const transcriptHtml = renderTranscriptHtml(set.transcript, set.vietnamese_transcript, set.audio);
        const scriptCard = document.createElement("div");
        scriptCard.innerHTML = renderScriptCardHtml(`p3-set-${set.set_index}`, transcriptHtml, explanationHtml);
        const innerScriptCard = scriptCard.firstElementChild;
        if (!setAlreadySubmitted) {
            innerScriptCard.classList.add("hidden");
        }
        
        setWrapper.appendChild(innerScriptCard);
        hookScriptCardToggler(`p3-set-${set.set_index}`);
        
        const submitHandler = () => {
            const numQs = set.questions.length;
            let correctCount = 0;
            
            set.questions.forEach(q => {
                const userVal = userSelections[q.slide_index];
                const correctVal = q.answer;
                
                const qOptions = qListDiv.querySelectorAll(`.choice-option[data-q-slide="${q.slide_index}"]`);
                qOptions.forEach(o => {
                    const oKey = o.getAttribute("data-key");
                    o.classList.remove("correct", "selected");
                    o.classList.add("checked-done");
                    
                    if (oKey === correctVal) {
                        o.classList.add("correct");
                    } else if (oKey === userVal) {
                        o.classList.add("incorrect");
                    }
                    const t = o.querySelector(".c-trans");
                    if (t) t.style.display = "block";
                });
                
                if (userVal === correctVal) {
                    correctCount++;
                }
                
                markQuestionAnswered(q.slide_index);
            });
            
            state.setQuiz.completedSets[set.set_index] = correctCount;
            
            scoreSpan.textContent = `Kết quả: ${correctCount} / ${numQs} câu đúng`;
            submitBtn.style.display = "none";
            if (currentIdx < sets.length - 1) {
                skipBtn.style.display = "none";
                nextBtn.style.display = "flex";
            }
            innerScriptCard.classList.remove("hidden");
            const revContent = innerScriptCard.querySelector(".reveal-content");
            if (revContent) revContent.classList.add("open");
            const svg = innerScriptCard.querySelector(".reveal-header svg");
            if (svg) svg.outerHTML = icons.chevronUp;
            qListDiv.querySelectorAll(".q-trans").forEach(qt => qt.style.display = "block");
            
            // Show result modal
            modalScore.textContent = correctCount;
            modalTotal.textContent = `/${numQs}`;
            
            let msg = "";
            if (correctCount === numQs) {
                msg = "Tuyệt vời! Bạn đã xuất sắc trả lời đúng tất cả các câu hỏi. Hãy tiếp tục phát huy nhé!";
                SoundEffects.playCorrect();
                let count = 0;
                const interval = setInterval(() => {
                    spawnConfetti(40, true);
                    count++;
                    if (count > 5) clearInterval(interval);
                }, 450);
            } else if (correctCount >= 2) {
                msg = "Khá tốt! Bạn đã trả lời đúng phần lớn câu hỏi. Hãy xem lại transcript để củng cố câu sai nhé.";
                SoundEffects.playCorrect();
                spawnConfetti(50);
            } else {
                msg = "Cố gắng lên! Bạn cần luyện tập thêm. Hãy xem lại transcript và từ vựng để cải thiện kỹ năng nghe.";
                SoundEffects.playWrong();
            }
            modalMessage.textContent = msg;
            
            // Submit to Google Forms background
            const studentName = localStorage.getItem("studentName") || "Ẩn danh";
            submitToGoogleForm(studentName, section.title, `Luyện tập (Đoạn ${set.set_index})`, correctCount, numQs);
            
            modalReviewBtn.onclick = () => {
                resultModal.classList.add("hidden");
            };
            
            modalRetryBtn.onclick = () => {
                resultModal.classList.add("hidden");
                scoreSpan.textContent = "";
                submitBtn.style.display = "flex";
                submitBtn.disabled = true;
                nextBtn.style.display = "none";
                innerScriptCard.classList.add("hidden");
                
                delete state.setQuiz.completedSets[set.set_index];
                
                set.questions.forEach(q => {
                    delete userSelections[q.slide_index];
                    delete state.setQuiz.answers[q.slide_index];
                    delete state.answeredQuestions[q.slide_index];
                    
                    const qOptions = qListDiv.querySelectorAll(`.choice-option[data-q-slide="${q.slide_index}"]`);
                    qOptions.forEach(o => {
                        o.classList.remove("checked-done", "correct", "incorrect");
                        o.disabled = false;
                    });
                });
                
                updateRouteProgress();
            };
            
            resultModal.classList.remove("hidden");
        };
        
        submitBtn.addEventListener("click", submitHandler);
        
        nextBtn.addEventListener("click", () => {
            state.setQuiz.currentIdx++;
            renderPracticeSets(sets, section);
        });
        
        practiceContentArea.appendChild(setWrapper);
    }

    function renderPracticeSetsSummary(sets, section) {
        practiceContentArea.innerHTML = "";
        
        let totalScore = 0;
        let totalQs = 0;
        
        sets.forEach(set => {
            totalScore += state.setQuiz.completedSets[set.set_index] || 0;
            totalQs += set.questions.length;
        });
        
        let msg = "";
        if (totalScore === totalQs) {
            msg = "THẬT SỰ QUÁ ĐỈNH! Bạn đã hoàn thành xuất sắc toàn bộ các đoạn hội thoại Part 3 với số điểm tối đa.";
            let count = 0;
            const interval = setInterval(() => {
                spawnConfetti(45, true);
                count++;
                if (count > 6) clearInterval(interval);
            }, 400);
        } else if (totalScore >= totalQs * 0.7) {
            msg = "CỰC KỲ TỐT! Kỹ năng nghe hiểu hội thoại Part 3 của bạn rất ấn tượng. Hãy xem lại các lỗi nhỏ nhé.";
            spawnConfetti(55);
        } else {
            msg = "CỐ GẮNG LÊN! Luyện nghe Part 3 cần sự kiên trì. Hãy dành thời gian xem kỹ transcript và nghe lại nhiều lần.";
        }
        
        const summaryCard = document.createElement("div");
        summaryCard.className = "quiz-summary-card";
        summaryCard.style.textAlign = "center";
        summaryCard.style.padding = "48px 40px";
        summaryCard.style.border = "1px solid var(--border)";
        summaryCard.style.background = "rgba(255, 255, 255, 0.015)";
        
        summaryCard.innerHTML = `
            <div style="font-size: 3.5rem; color: var(--color-gold); margin-bottom: 20px;">🏆</div>
            <h3 style="font-size: 1.6rem; margin-bottom: 12px; font-weight: 800; text-transform: uppercase;">KẾT QUẢ BÀI THI PART 3</h3>
            <div style="font-size: 2.8rem; font-weight: 800; color: var(--color-blue); margin-bottom: 16px;">
                ${totalScore} / ${totalQs}
            </div>
            <p style="color: var(--text-muted); font-size: 1.05rem; margin-bottom: 36px; line-height: 1.7; max-width: 500px; margin-left: auto; margin-right: auto;">${msg}</p>
            <div style="display: flex; gap: 16px; justify-content: center; flex-wrap: wrap;">
                <button class="btn btn-primary" id="btn-p3-retry" style="padding: 12px 24px; font-weight: 700;">LÀM LẠI TOÀN BỘ</button>
                <button class="btn btn-secondary" id="btn-p3-review" style="padding: 12px 24px; font-weight: 700;">XEM LẠI CÁC ĐÁP ÁN</button>
            </div>
        `;
        
        practiceContentArea.appendChild(summaryCard);
        
        document.getElementById("btn-p3-retry").addEventListener("click", () => {
            state.setQuiz = {
                sectionId: section.id,
                sets: sets,
                currentIdx: 0,
                completedSets: {},
                reviewMode: false,
                answers: {}
            };
            
            sets.forEach(set => {
                set.questions.forEach(q => {
                    delete state.answeredQuestions[q.slide_index];
                });
            });
            updateRouteProgress();
            try {
                localStorage.setItem("toeic_answered_questions", JSON.stringify(state.answeredQuestions));
            } catch (e) {}
            
            renderPracticeSets(sets, section);
        });
        
        document.getElementById("btn-p3-review").addEventListener("click", () => {
            state.setQuiz.reviewMode = true;
            renderPracticeSets(sets, section);
        });
    }

    function renderPracticeSetsReview(sets, section) {
        practiceContentArea.innerHTML = "";
        practiceContentArea.style.maxWidth = "1000px";
        practiceContentArea.style.margin = "0 auto";
        
        const reviewHeader = document.createElement("div");
        reviewHeader.className = "quiz-progress-header";
        reviewHeader.style.display = "flex";
        reviewHeader.style.justifyContent = "space-between";
        reviewHeader.style.alignItems = "center";
        reviewHeader.style.marginBottom = "24px";
        reviewHeader.style.padding = "14px 20px";
        reviewHeader.style.background = "rgba(255, 255, 255, 0.015)";
        reviewHeader.style.border = "1px solid var(--border)";
        
        const reviewTitle = document.createElement("span");
        reviewTitle.style.fontWeight = "700";
        reviewTitle.style.fontSize = "0.9rem";
        reviewTitle.textContent = "XEM LẠI CÁC ĐOẠN HỘI THOẠI & TRANSCRIPTS";
        
        const backBtn = document.createElement("button");
        backBtn.className = "mini-btn";
        backBtn.style.padding = "6px 12px";
        backBtn.textContent = "QUAY LẠI TỔNG KẾT";
        backBtn.style.borderRadius = "0px !important";
        backBtn.addEventListener("click", () => {
            state.setQuiz.currentIdx = sets.length; // triggers summary
            renderPracticeSets(sets, section);
        });
        
        reviewHeader.appendChild(reviewTitle);
        reviewHeader.appendChild(backBtn);
        practiceContentArea.appendChild(reviewHeader);

        sets.forEach(set => {
            const setWrapper = document.createElement("div");
            setWrapper.className = "practice-set-card";
            setWrapper.style.padding = "24px";
            setWrapper.style.marginBottom = "24px";
            setWrapper.style.border = "1px solid var(--border)";
            setWrapper.style.background = "rgba(255, 255, 255, 0.01)";
            
            const setHeader = document.createElement("h3");
            setHeader.style.fontSize = "1.1rem";
            setHeader.style.marginBottom = "16px";
            setHeader.style.fontWeight = "800";
            setHeader.textContent = `ĐOẠN HỘI THOẠI ${set.set_index}`;
            setWrapper.appendChild(setHeader);
            
            const audioDiv = document.createElement("div");
            setWrapper.appendChild(audioDiv);
            createAudioPlayer(set.audio, audioDiv);
            
            if (set.image) {
                const imgDiv = document.createElement("div");
                imgDiv.style.textAlign = "center";
                imgDiv.style.marginTop = "20px";
                imgDiv.style.marginBottom = "20px";
                const imgSrc = set.image.startsWith("http") || set.image.startsWith("data/") || set.image.startsWith("media/")
                    ? set.image
                    : (set.image.startsWith("Slide") ? `data/graphics/${set.image}` : `media/${set.image}`);
                imgDiv.innerHTML = `<img src="${imgSrc}" alt="Graphic for Set ${set.set_index}" style="max-width: 100%; max-height: 400px; object-fit: contain; border-radius: 8px;">`;
                setWrapper.appendChild(imgDiv);
            }
            
            const qListDiv = document.createElement("div");
            setWrapper.appendChild(qListDiv);
            
            set.questions.forEach(q => {
                const qCard = document.createElement("div");
                qCard.className = "question-block";
                qCard.style.padding = "20px";
                qCard.style.marginTop = "16px";
                
                const savedAns = state.setQuiz.answers[q.slide_index];
                const choicesHtml = renderChoicesHtml(q, true, savedAns);
                const questionTextHtml = renderQuestionTextHtml(q, `rev-set-q-${q.slide_index}`, `<strong>QUESTION ${q.id}:</strong> `);
                
                qCard.innerHTML = `
                    ${questionTextHtml}
                    <div class="choices-stack" style="margin-top: 12px;">
                        ${choicesHtml}
                    </div>
                `;
                qListDiv.appendChild(qCard);
            });
            
            // Explanations & transcript
            let explanationHtml = "";
            set.questions.forEach(sq => {
                if (sq.explanation) {
                    explanationHtml += `
                        <div class="explanation-box" style="margin-bottom: 16px; padding: 14px 18px; border: 1px solid var(--border); border-left: 4px solid var(--color-blue); background: rgba(59, 130, 246, 0.015);">
                            <h5 style="color: var(--color-blue); margin: 0 0 10px 0; font-size: 0.98rem; font-weight: 700; text-transform: uppercase; letter-spacing: 0.02em;">
                                Giải thích QUESTION ${sq.id}:
                            </h5>
                            <div class="explanation-body" style="font-size: 0.98rem; line-height: 1.65; color: var(--text-main);">
                                ${sq.explanation}
                            </div>
                        </div>
                    `;
                }
            });
            
            let allVocab = [];
            set.questions.forEach(sq => {
                if (sq.vocabulary && sq.vocabulary.length > 0) {
                    allVocab = allVocab.concat(sq.vocabulary);
                }
            });
            if (allVocab.length > 0) {
                let vocabItems = allVocab.map(v => `
                    <div style="margin-bottom: 8px; font-size: 1.05rem;">
                        <span style="font-weight: 700; color: #0284c7;">${v.pos === 'v' && v.base && v.gerund && v.base !== v.gerund ? `${v.base} ➔ ${v.gerund}` : v.en}</span> 
                        <span style="color: #64748b; font-size: 0.9em; font-family: monospace;">${v.ipa}</span>
                        <span style="color: #a855f7; font-size: 0.9em; font-style: italic;">(${v.pos})</span>: 
                        <span style="color: var(--text-main);">${v.vi}</span>
                        <span onclick="playTTS(this.dataset.text, event)" data-text="${(v.pos === 'v' && v.base && v.gerund && v.base !== v.gerund ? v.base + ', ' + v.gerund : (v.base || v.en)).replace(/"/g, '&quot;')}" style="cursor: pointer; margin-left: 6px; opacity: 0.6; font-size: 1.1em;" onmouseover="this.style.opacity='1'" onmouseout="this.style.opacity='0.6'" title="Đọc từ này">🔊</span>
                    </div>
                `).join('');
                explanationHtml += `
                    <div class="p1-vocab-box" style="margin-top: 20px; padding: 18px 20px; border-radius: 12px; background: var(--bg-sidebar); border: 1px solid var(--border); box-shadow: inset 0 2px 4px rgba(0,0,0,0.05);">
                        <h4 style="font-weight: 800; font-size: 1.1rem; color: #10b981; margin-bottom: 15px; display: flex; align-items: center; gap: 8px; text-transform: uppercase;">
                            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H20v20H6.5a2.5 2.5 0 0 1 0-5H20"/></svg>
                            Từ vựng hữu ích
                        </h4>
                        ${vocabItems}
                    </div>
                `;
            }
            
            const transcriptHtml = renderTranscriptHtml(set.transcript, set.vietnamese_transcript, set.audio);
            const scriptCard = document.createElement("div");
            scriptCard.innerHTML = renderScriptCardHtml(`rev-p3-set-${set.set_index}`, transcriptHtml, explanationHtml);
            setWrapper.appendChild(scriptCard.firstElementChild);
            hookScriptCardToggler(`rev-p3-set-${set.set_index}`);
            
            practiceContentArea.appendChild(setWrapper);
        });
    }




// ================= PART 02 FUNCTIONS =================
    function initializePart02Sidebar() {
        if (!part2ConceptsNavList) return;

        part2ConceptsNavList.innerHTML = "";

        if (part2PracticeNavList && typeof practiceTestsP2 !== "undefined") {
            part2PracticeNavList.innerHTML = "";
            practiceTestsP2.forEach(test => {
                const item = document.createElement("div");
                item.className = "submenu-item";
                item.setAttribute("data-id", test.id);
                item.setAttribute("data-type", "practice_test");

                const locked = isContentLocked(2, test.id);
                const savedAnswers = state.answeredQuestions[`p2_test_${test.id}`] || null;
                let statusBadge = "";
                if (savedAnswers) {
                    statusBadge = " ✅";
                }
                item.textContent = `${test.title}${locked ? ' 🔒' : statusBadge}`;

                item.addEventListener("click", (e) => {
                    e.stopPropagation();
                    if (isContentLocked(2, test.id)) {
                        window.showPaywallModal(() => loadPart02Test(test.id), "Phần 02 hiện đang tạm khoá cho tài khoản của bạn. Vui lòng hoàn thành các bài học hiện tại hoặc liên hệ giáo viên để được mở thêm!");
                        return;
                    }
                    loadPart02Test(test.id);
                });
                part2PracticeNavList.appendChild(item);
            });
        }

        if (typeof categoryTreeP2 !== "undefined") {
            categoryTreeP2.forEach(node => {
                if (node.id === "overview") return;
                if (node.type === "item") {
                    const submenuItem = document.createElement("div");
                    submenuItem.className = "submenu-item";
                    submenuItem.setAttribute("data-id", node.id);

                    const locked = isContentLocked(2, node.id);
                    let text = node.title.toUpperCase();
                    if (locked) {
                        text += " 🔒";
                    }
                    submenuItem.textContent = text;

                    submenuItem.addEventListener("click", (e) => {
                        e.stopPropagation();
                        if (isContentLocked(2, node.id)) {
                            window.showPaywallModal(() => loadSectionP2(node.id), "Phần 02 hiện đang tạm khoá cho tài khoản của bạn. Vui lòng hoàn thành các bài học hiện tại hoặc liên hệ giáo viên để được mở thêm!");
                            return;
                        }
                        loadSectionP2(node.id);
                    });
                    part2ConceptsNavList.appendChild(submenuItem);

                } else if (node.type === "group") {
                    const groupHeader = document.createElement("div");
                    groupHeader.className = "sidebar-group-header";
                    groupHeader.textContent = node.title.toUpperCase();
                    part2ConceptsNavList.appendChild(groupHeader);

                    node.items.forEach(item => {
                        const submenuItem = document.createElement("div");
                        submenuItem.className = "submenu-item group-item";
                        submenuItem.setAttribute("data-id", item.id);

                        const locked = isContentLocked(2, item.id);
                        let text = item.title.toUpperCase();
                        if (locked) {
                            text += " 🔒";
                        }
                        submenuItem.textContent = text;

                        submenuItem.addEventListener("click", (e) => {
                            e.stopPropagation();
                            if (isContentLocked(2, item.id)) {
                                window.showPaywallModal(() => loadSectionP2(item.id, "theory"), "Phần 02 hiện đang tạm khoá cho tài khoản của bạn. Vui lòng hoàn thành các bài học hiện tại hoặc liên hệ giáo viên để được mở thêm!");
                                return;
                            }
                            loadSectionP2(item.id, "theory");
                        });
                        part2ConceptsNavList.appendChild(submenuItem);
                    });
                }
            });
        }
    }


    // ================= PART 02 PRACTICE TEST FUNCTIONS =================
    let p2ExamTimerInterval = null;
    let p2ExamSecondsElapsed = 0;

    function formatTime(secs) {
        const m = Math.floor(secs / 60).toString().padStart(2, '0');
        const s = (secs % 60).toString().padStart(2, '0');
        return `${m}:${s}`;
    }

    function loadPart02Test(testId) {
        if (isContentLocked(2, testId)) {
            window.showPaywallModal(() => loadPart02Test(testId), "Phần 02 hiện đang tạm khoá cho tài khoản của bạn. Vui lòng hoàn thành các bài học hiện tại hoặc liên hệ giáo viên để được mở thêm!");
            return;
        }
        state.part02ActiveSection = testId;
        
        // Highlight active sidebar item
        document.querySelectorAll(".submenu-item").forEach(el => {
            if (el.getAttribute('data-id') === testId) {
                el.classList.add('active');
            } else {
                el.classList.remove('active');
            }
        });

        // Set breadcrumbs
        if (breadParentP2) breadParentP2.textContent = "LUYỆN TẬP";
        if (breadCurrentP2) breadCurrentP2.textContent = testId.toUpperCase().replace('_', ' ');
        const testObj = (window.part02PracticeData || []).find(t => t.id === testId);
        if (panelTitleP2) panelTitleP2.textContent = testObj ? `LUYỆN TẬP: ${testObj.title}` : `LUYỆN TẬP: ${testId.toUpperCase()}`;

        // Hide theory/examples panel and display test panel
        if (secTheoryP2) secTheoryP2.classList.remove("active");
        if (secExamplesP2) secExamplesP2.classList.remove("active");
        if (secVocabularyP2) secVocabularyP2.classList.remove("active");
        if (secPracticeP2) secPracticeP2.classList.remove("active");
        if (secTestP2) secTestP2.classList.add("active");

        if (!window.part02PracticeData) {
            if (testContentAreaP2) testContentAreaP2.innerHTML = "<p style='padding: 30px; text-align: center; color: #ef4444;'>Dữ liệu bài thi đang được tải...</p>";
            return;
        }

        const testData = window.part02PracticeData.find(t => t.id === testId);
        if (!testData) {
            if (testContentAreaP2) testContentAreaP2.innerHTML = "<p style='padding: 30px; text-align: center; color: #ef4444;'>Không tìm thấy đề thi này.</p>";
            return;
        }

        // Check if user already submitted this test
        const savedResult = state.answeredQuestions[`p2_test_${testId}`];
        if (savedResult && savedResult.submitted) {
            renderPart02Review(testData, savedResult.answers);
        } else {
            renderPart02ExamSheet(testData);
        }
    }

    function renderPart02ExamSheet(testData) {
        if (!testContentAreaP2) return;
        
        // Clear previous timer
        if (p2ExamTimerInterval) clearInterval(p2ExamTimerInterval);
        p2ExamSecondsElapsed = 0;
        
        // Retrieve temporary in-progress answers if any
        const tempKey = `p2_temp_answers_${testData.id}`;
        let tempAnswers = {};
        try {
            tempAnswers = JSON.parse(localStorage.getItem(tempKey)) || {};
        } catch(e) {}

        let questionsRowsHtml = '';
        testData.questions.forEach(q => {
            const qNum = q.id;
            const currentSelected = tempAnswers[qNum] || null;
            
            questionsRowsHtml += `
                <div class="p2-exam-row" id="p2-q-row-${qNum}">
                    <div class="p2-q-number">
                        <span class="p2-q-num-badge">${qNum < 10 ? '0' + qNum : qNum}</span>
                    </div>
                    <div class="p2-bubble-group">
                        ${['A', 'B', 'C'].map(choice => `
                            <button type="button" 
                                    class="p2-bubble-btn ${currentSelected === choice ? 'selected' : ''}" 
                                    data-qid="${qNum}" 
                                    data-choice="${choice}"
                                    onclick="window.selectP2BubbleAnswer('${testData.id}', ${qNum}, '${choice}')">
                                ${choice}
                            </button>
                        `).join('')}
                    </div>
                    <div class="p2-q-status" id="p2-q-status-${qNum}">
                        ${currentSelected ? '<span class="status-dot answered" title="Đã chọn"></span>' : '<span class="status-dot pending" title="Chưa chọn"></span>'}
                    </div>
                </div>
            `;
        });

        const html = `
            <style>
                .p2-exam-wrapper {
                    max-width: 900px;
                    margin: 0 auto;
                    padding-bottom: 60px;
                }
                .p2-exam-hero {
                    background: radial-gradient(circle at 10% 10%, rgba(59, 130, 246, 0.15), transparent 60%),
                                linear-gradient(135deg, #0f172a 0%, #1e1b4b 100%);
                    border: 1px solid rgba(255, 255, 255, 0.1);
                    border-radius: 20px;
                    padding: 30px;
                    margin-bottom: 25px;
                    box-shadow: 0 10px 30px rgba(0,0,0,0.25);
                    position: sticky;
                    top: 15px;
                    z-index: 50;
                    backdrop-filter: blur(16px);
                }
                .p2-exam-hero-header {
                    display: flex;
                    justify-content: space-between;
                    align-items: center;
                    margin-bottom: 20px;
                    flex-wrap: wrap;
                    gap: 15px;
                }
                .p2-exam-title-box h2 {
                    font-size: 1.5rem;
                    font-weight: 800;
                    color: #f8fafc;
                    letter-spacing: -0.02em;
                    margin: 0 0 4px 0;
                }
                .p2-exam-title-box p {
                    color: #94a3b8;
                    font-size: 0.9rem;
                    margin: 0;
                }
                .p2-timer-badge {
                    display: flex;
                    align-items: center;
                    gap: 8px;
                    background: rgba(15, 23, 42, 0.8);
                    border: 1px solid rgba(59, 130, 246, 0.4);
                    padding: 8px 18px;
                    border-radius: 50px;
                    font-size: 1.15rem;
                    font-weight: 800;
                    color: #38bdf8;
                    box-shadow: 0 0 15px rgba(56, 189, 248, 0.2);
                    font-family: monospace;
                }
                .p2-audio-wrapper {
                    display: flex;
                    align-items: center;
                    gap: 15px;
                    background: rgba(0, 0, 0, 0.3);
                    padding: 12px 18px;
                    border-radius: 12px;
                    border: 1px solid rgba(255, 255, 255, 0.05);
                }
                .p2-audio-wrapper audio {
                    width: 100%;
                    outline: none;
                }
                .p2-exam-progress-bar {
                    display: flex;
                    justify-content: space-between;
                    align-items: center;
                    margin-top: 15px;
                    font-size: 0.85rem;
                    color: #94a3b8;
                    font-weight: 600;
                }
                .p2-sheet-card {
                    background: var(--bg-card);
                    border: 1px solid var(--border);
                    border-radius: 20px;
                    padding: 30px 40px;
                    box-shadow: 0 10px 30px rgba(0,0,0,0.05);
                }
                .p2-sheet-instructions {
                    background: rgba(59, 130, 246, 0.06);
                    border-left: 4px solid #3b82f6;
                    padding: 14px 18px;
                    border-radius: 8px;
                    margin-bottom: 25px;
                    font-size: 0.95rem;
                    line-height: 1.5;
                    color: var(--text-main);
                }
                .p2-exam-grid {
                    display: flex;
                    flex-direction: column;
                    gap: 12px;
                }
                .p2-exam-row {
                    display: flex;
                    align-items: center;
                    padding: 12px 20px;
                    background: rgba(255, 255, 255, 0.02);
                    border: 1px solid rgba(255, 255, 255, 0.06);
                    border-radius: 14px;
                    transition: all 0.2s ease;
                }
                .p2-exam-row:hover {
                    background: rgba(255, 255, 255, 0.05);
                    border-color: rgba(99, 102, 241, 0.3);
                    transform: translateX(4px);
                }
                .p2-q-number {
                    min-width: 90px;
                    display: flex;
                    align-items: center;
                    gap: 6px;
                }
                .p2-q-num-badge {
                    font-weight: 800;
                    font-size: 1.1rem;
                    color: var(--text-main);
                    background: rgba(255, 255, 255, 0.08);
                    padding: 4px 12px;
                    border-radius: 8px;
                    border: 1px solid rgba(255, 255, 255, 0.1);
                }
                .p2-bubble-group {
                    display: flex;
                    gap: 16px;
                    flex: 1;
                    justify-content: center;
                }
                .p2-bubble-btn {
                    width: 50px;
                    height: 50px;
                    border-radius: 50%;
                    background: rgba(255, 255, 255, 0.05);
                    border: 2px solid rgba(255, 255, 255, 0.15);
                    color: var(--text-main);
                    font-size: 1.15rem;
                    font-weight: 800;
                    cursor: pointer;
                    transition: all 0.25s cubic-bezier(0.175, 0.885, 0.32, 1.275);
                    outline: none;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                }
                .p2-bubble-btn:hover {
                    border-color: #38bdf8;
                    color: #38bdf8;
                    transform: scale(1.1);
                    background: rgba(56, 189, 248, 0.1);
                }
                .p2-bubble-btn.selected {
                    background: var(--accent-ink);
                    border-color: #38bdf8;
                    color: #ffffff;
                    transform: scale(1.1);
                    box-shadow: 0 0 15px rgba(37, 99, 235, 0.6);
                }
                .p2-q-status {
                    min-width: 40px;
                    display: flex;
                    justify-content: flex-end;
                }
                .status-dot {
                    width: 10px;
                    height: 10px;
                    border-radius: 50%;
                }
                .status-dot.answered { background: #10b981; box-shadow: 0 0 8px rgba(16, 185, 129, 0.8); }
                .status-dot.pending { background: rgba(255, 255, 255, 0.15); }
                .p2-submit-bar {
                    margin-top: 35px;
                    display: flex;
                    justify-content: center;
                    gap: 15px;
                }
                .p2-submit-btn {
                    background: linear-gradient(135deg, var(--accent-strong) 0%, #2d6f62 100%);
                    color: white;
                    border: none;
                    padding: 16px 45px;
                    font-size: 1.1rem;
                    font-weight: 800;
                    border-radius: 12px;
                    cursor: pointer;
                    box-shadow: 0 10px 25px rgba(37, 99, 235, 0.35);
                    transition: all 0.3s ease;
                    display: flex;
                    align-items: center;
                    gap: 10px;
                }
                .p2-submit-btn:hover {
                    transform: translateY(-2px);
                    box-shadow: 0 15px 30px rgba(37, 99, 235, 0.45);
                    background: linear-gradient(135deg, #1d4ed8 0%, #1e40af 100%);
                }
            </style>

            <div class="p2-exam-wrapper">
                <!-- STICKY TOP AUDIO & TIMER -->
                <div class="p2-exam-hero">
                    <div class="p2-exam-hero-header">
                        <div class="p2-exam-title-box">
                            <h2>MÔ PHỎNG THI THẬT: ${testData.title}</h2>
                            <p>Part 2: Questions 07 - 31 (25 câu hỏi phản xạ)</p>
                        </div>
                        <div class="p2-timer-badge" id="p2-timer-display">
                            ⏱️ 00:00
                        </div>
                    </div>
                    
                    <div class="p2-audio-wrapper">
                        <audio id="p2-main-audio" src="${testData.audio}" controls></audio>
                    </div>

                    <div class="p2-exam-progress-bar">
                        <span id="p2-answered-counter">Đã chọn: ${Object.keys(tempAnswers).length} / 25 câu</span>
                        <span>Đề thi ETS TOEIC Listening</span>
                    </div>
                </div>

                <!-- BUBBLE SHEET -->
                <div class="p2-sheet-card">
                    <div class="p2-sheet-instructions">
                        <strong>📌 Hướng dẫn làm bài thi:</strong> Đề thi mô phỏng chính xác format thi thật TOEIC Part 2. Câu hỏi và đáp án <strong>hoàn toàn không in trên đề</strong>. Hãy bật Audio để nghe và click chọn phương án <strong>A, B hoặc C</strong> tương ứng. Sau khi hoàn thành, nhấn <strong>NỘP BÀI</strong> để xem toàn bộ Transcript, Dịch chi tiết, Lời giải và Từ vựng hữu ích.
                    </div>

                    <div class="p2-exam-grid">
                        ${questionsRowsHtml}
                    </div>

                    <div class="p2-submit-bar">
                        <button type="button" class="p2-submit-btn" onclick="window.submitP2Exam('${testData.id}')">
                            <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.5"><polyline points="20 6 9 17 4 12"/></svg>
                            NỘP BÀI THI
                        </button>
                    </div>
                </div>
            </div>
        `;

        testContentAreaP2.innerHTML = html;

        // Start Timer
        const timerDisplay = document.getElementById("p2-timer-display");
        p2ExamTimerInterval = setInterval(() => {
            p2ExamSecondsElapsed++;
            if (timerDisplay) {
                timerDisplay.innerHTML = `⏱️ ${formatTime(p2ExamSecondsElapsed)}`;
            }
        }, 1000);
    }

    // Global helper to select bubble answer
    window.selectP2BubbleAnswer = function(testId, qNum, choice) {
        const tempKey = `p2_temp_answers_${testId}`;
        let tempAnswers = {};
        try {
            tempAnswers = JSON.parse(localStorage.getItem(tempKey)) || {};
        } catch(e) {}

        tempAnswers[qNum] = choice;
        try {
            localStorage.setItem(tempKey, JSON.stringify(tempAnswers));
        } catch(e) {}

        // Update UI row
        const row = document.getElementById(`p2-q-row-${qNum}`);
        if (row) {
            row.querySelectorAll('.p2-bubble-btn').forEach(btn => {
                if (btn.getAttribute('data-choice') === choice) {
                    btn.classList.add('selected');
                } else {
                    btn.classList.remove('selected');
                }
            });
        }

        const statusDot = document.getElementById(`p2-q-status-${qNum}`);
        if (statusDot) {
            statusDot.innerHTML = '<span class="status-dot answered" title="Đã chọn"></span>';
        }

        const counter = document.getElementById("p2-answered-counter");
        if (counter) {
            counter.textContent = `Đã chọn: ${Object.keys(tempAnswers).length} / 25 câu`;
        }
    };

    // Global submit handler
    window.submitP2Exam = function(testId) {
        const testData = (window.part02PracticeData || []).find(t => t.id === testId);
        if (!testData) return;

        const tempKey = `p2_temp_answers_${testId}`;
        let tempAnswers = {};
        try {
            tempAnswers = JSON.parse(localStorage.getItem(tempKey)) || {};
        } catch(e) {}

        const answeredCount = Object.keys(tempAnswers).length;
        if (answeredCount < 25) {
            const unanswered = 25 - answeredCount;
            if (!confirm(`Bạn còn ${unanswered} câu chưa làm. Bạn có chắc chắn muốn nộp bài ngay bây giờ?`)) {
                return;
            }
        }

        // Stop timer
        if (p2ExamTimerInterval) clearInterval(p2ExamTimerInterval);

        // Calculate score
        let correctCount = 0;
        testData.questions.forEach(q => {
            if (tempAnswers[q.id] === q.answer) {
                correctCount++;
            }
        });

        // Save submitted state to state.answeredQuestions
        const resultRecord = {
            submitted: true,
            score: correctCount,
            total: 25,
            percentage: Math.round((correctCount / 25) * 100),
            answers: tempAnswers,
            timeSpent: p2ExamSecondsElapsed,
            timestamp: new Date().toISOString()
        };

        state.answeredQuestions[`p2_test_${testId}`] = resultRecord;
        try {
            localStorage.setItem("toeic_answered_questions", JSON.stringify(state.answeredQuestions));
            localStorage.removeItem(tempKey);
        } catch(e) {}

        // Sound effect and celebratory confetti
        if (correctCount >= 18) {
            if (window.SoundEffects) window.SoundEffects.playCorrect();
            if (window.launchConfetti) window.launchConfetti();
        } else if (correctCount >= 13) {
            if (window.SoundEffects) window.SoundEffects.playCorrect();
        } else {
            if (window.SoundEffects) window.SoundEffects.playWrong();
        }

        // Refresh sidebar badge
        initializePart02Sidebar();
        updateRouteProgress();

        // Render review
        renderPart02Review(testData, tempAnswers);
        window.scrollTo({ top: 0, behavior: 'smooth' });
    };

    // Global retry handler
    window.retryP2Test = function(testId) {
        if (!confirm("Bạn có muốn làm lại bài thi này? Lịch sử điểm số trước đó sẽ được làm mới.")) {
            return;
        }
        delete state.answeredQuestions[`p2_test_${testId}`];
        try {
            localStorage.setItem("toeic_answered_questions", JSON.stringify(state.answeredQuestions));
            localStorage.removeItem(`p2_temp_answers_${testId}`);
        } catch(e) {}
        
        initializePart02Sidebar();
        updateRouteProgress();
        loadPart02Test(testId);
    };

    function renderPart02Review(testData, userAnswers) {
        if (!testContentAreaP2) return;

        userAnswers = userAnswers || {};
        let correctCount = 0;
        testData.questions.forEach(q => {
            if (userAnswers[q.id] === q.answer) {
                correctCount++;
            }
        });

        const percent = Math.round((correctCount / 25) * 100);
        let performanceBadge = "Cần cải thiện thêm";
        let badgeColor = "#ef4444";
        if (percent >= 80) {
            performanceBadge = "Xuất sắc! Phản xạ rất tốt";
            badgeColor = "#10b981";
        } else if (percent >= 60) {
            performanceBadge = "Đạt yêu cầu! Tiếp tục phát huy";
            badgeColor = "#3b82f6";
        }

        let reviewQuestionsHtml = '';
        testData.questions.forEach(q => {
            const qNum = q.id;
            const userPick = userAnswers[qNum] || "Chưa chọn";
            const isCorrect = userPick === q.answer;
            
            // Build choices transcript
            const qAudioSrc = q.audio || `media/part02_practice/questions/t${testData.id.split('_')[1]}_q${qNum < 10 ? '0' + qNum : qNum}.mp3`;
            const wrapP2 = (txt, li) => (window.clickableTranscript && txt)
                ? window.clickableTranscript.wrapLineHtml(txt, "", qAudioSrc, li, "part02")
                : (txt || "");

            let choicesTranscriptHtml = '';
            ['A', 'B', 'C'].forEach((opt, optIdx) => {
                const isCorrectOpt = opt === q.answer;
                const isUserOpt = opt === userPick;
                let optClass = "p2-review-opt";
                if (isCorrectOpt) optClass += " correct-opt";
                else if (isUserOpt && !isCorrect) optClass += " incorrect-opt";

                const enText = wrapP2(q.choices[opt] || "", optIdx + 1);
                const viText = (q.vietnamese_choices && q.vietnamese_choices[opt]) ? q.vietnamese_choices[opt] : "";

                choicesTranscriptHtml += `
                    <div class="${optClass}">
                        <div class="opt-label">(${opt})</div>
                        <div class="opt-content">
                            <div class="opt-en">${enText} ${isCorrectOpt ? '<span class="correct-tag">✓ ĐÁP ÁN ĐÚNG</span>' : ''}</div>
                            ${viText ? `<div class="opt-vi">${viText}</div>` : ''}
                        </div>
                    </div>
                `;
            });

            // Build vocabulary box
            let vocabHtml = '';
            if (q.vocabulary && q.vocabulary.length > 0) {
                const vItems = q.vocabulary.map(v => `
                    <div class="p2-vocab-item">
                        <span class="v-word">${v.en}</span>
                        <span class="v-ipa">${v.ipa}</span>
                        <span class="v-pos">(${v.pos})</span>: 
                        <span class="v-meaning">${v.vi}</span>
                        <span class="v-tts" onclick="playTTS(this.dataset.text, event)" data-text="${v.en.replace(/"/g, '&quot;')}" title="Nghe phát âm">🔊</span>
                    </div>
                `).join('');
                vocabHtml = `
                    <div class="p2-review-vocab-card">
                        <h5>📚 TỪ VỰNG HỮU ÍCH</h5>
                        <div class="p2-vocab-list">${vItems}</div>
                    </div>
                `;
            }

            reviewQuestionsHtml += `
                <div class="p2-review-card ${isCorrect ? 'is-correct' : 'is-wrong'}" id="review-card-q${qNum}">
                    <div class="p2-review-card-header">
                        <div class="p2-review-q-num">
                            <span class="badge-num">CÂU ${qNum < 10 ? '0' + qNum : qNum}</span>
                            <span class="badge-result ${isCorrect ? 'correct' : 'incorrect'}">
                                ${isCorrect ? '✓ ĐÚNG' : '✗ SAI'}
                            </span>
                        </div>
                        <div class="p2-review-comparison">
                            <span>Bạn chọn: <strong class="${isCorrect ? 'text-green' : 'text-red'}">${userPick}</strong></span>
                            <span>Đáp án đúng: <strong class="text-green">${q.answer}</strong></span>
                        </div>
                    </div>

                    <!-- TRANSCRIPT QUESTION & AUDIO GỐC -->
                    <div class="p2-review-prompt-box">
                        <div class="prompt-en">
                            <span>🔊 <strong>${wrapP2(q.question, 0)}</strong></span>
                        </div>
                        ${q.vietnamese_question ? `<div class="prompt-vi">👉 Dịch: <em>${q.vietnamese_question}</em></div>` : ''}

                        <div class="prompt-audio-bar">
                            <div class="audio-tag">
                                <svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor"><path d="M12 3v10.55c-.59-.34-1.27-.55-2-.55-2.21 0-4 1.79-4 4s1.79 4 4 4 4-1.79 4-4V7h4V3h-6z"/></svg>
                                <span>AUDIO GỐC CÂU ${qNum}</span>
                            </div>
                            <audio controls src="${qAudioSrc}" preload="none" onplay="document.querySelectorAll('audio').forEach(a => { if (a !== this) a.pause(); })"></audio>
                        </div>
                    </div>

                    <!-- TRANSCRIPT CHOICES -->
                    <div class="p2-review-choices-container">
                        ${choicesTranscriptHtml}
                    </div>

                    <!-- EXPLANATION -->
                    ${q.explanation ? `
                        <div class="p2-review-explanation-card">
                            <h5>💡 LỜI GIẢI CHI TIẾT</h5>
                            ${q.explanation}
                        </div>
                    ` : ''}

                    <!-- VOCABULARY -->
                    ${vocabHtml}
                </div>
            `;
        });

        const html = `
            <style>
                .p2-review-wrapper {
                    max-width: 900px;
                    margin: 0 auto;
                    padding-bottom: 60px;
                }
                .p2-score-banner {
                    background: radial-gradient(circle at 10% 10%, rgba(37, 99, 235, 0.2), transparent 70%),
                                linear-gradient(135deg, #0f172a 0%, #1e1b4b 100%);
                    border: 1px solid rgba(255, 255, 255, 0.1);
                    border-radius: 24px;
                    padding: 35px 40px;
                    margin-bottom: 30px;
                    box-shadow: 0 15px 40px rgba(0,0,0,0.3);
                    text-align: center;
                }
                .p2-score-banner h2 {
                    font-size: 1.8rem;
                    font-weight: 800;
                    color: #f8fafc;
                    margin: 0 0 10px 0;
                }
                .p2-score-banner p {
                    color: #94a3b8;
                    margin: 0 0 25px 0;
                    font-size: 1rem;
                }
                .p2-score-circle-group {
                    display: flex;
                    justify-content: center;
                    gap: 30px;
                    margin-bottom: 25px;
                    flex-wrap: wrap;
                }
                .p2-score-stat-box {
                    background: rgba(255, 255, 255, 0.04);
                    border: 1px solid rgba(255, 255, 255, 0.08);
                    padding: 15px 25px;
                    border-radius: 16px;
                    min-width: 140px;
                }
                .p2-stat-num {
                    font-size: 2.2rem;
                    font-weight: 900;
                    color: #38bdf8;
                    line-height: 1.1;
                }
                .p2-stat-label {
                    font-size: 0.85rem;
                    color: #94a3b8;
                    text-transform: uppercase;
                    letter-spacing: 0.05em;
                    margin-top: 5px;
                }
                .p2-banner-actions {
                    display: flex;
                    justify-content: center;
                    gap: 15px;
                    margin-top: 20px;
                }
                .btn-retry-p2 {
                    background: rgba(255, 255, 255, 0.1);
                    color: #f8fafc;
                    border: 1px solid rgba(255, 255, 255, 0.2);
                    padding: 12px 28px;
                    border-radius: 10px;
                    font-weight: 700;
                    cursor: pointer;
                    display: flex;
                    align-items: center;
                    gap: 8px;
                    transition: all 0.2s;
                }
                .btn-retry-p2:hover {
                    background: rgba(255, 255, 255, 0.18);
                    transform: translateY(-2px);
                }
                .p2-review-card {
                    background: var(--bg-card);
                    border: 1px solid var(--border);
                    border-radius: 20px;
                    padding: 28px 32px;
                    margin-bottom: 25px;
                    box-shadow: 0 4px 20px rgba(0,0,0,0.06);
                    transition: all 0.3s ease;
                }
                .p2-review-card.is-correct { border-left: 6px solid #10b981; }
                .p2-review-card.is-wrong { border-left: 6px solid #ef4444; }
                .p2-review-card-header {
                    display: flex;
                    justify-content: space-between;
                    align-items: center;
                    margin-bottom: 18px;
                    flex-wrap: wrap;
                    gap: 10px;
                }
                .p2-review-q-num {
                    display: flex;
                    align-items: center;
                    gap: 10px;
                }
                .badge-num {
                    font-size: 1.1rem;
                    font-weight: 800;
                    color: var(--text-main);
                }
                .badge-result {
                    padding: 4px 10px;
                    border-radius: 6px;
                    font-size: 0.8rem;
                    font-weight: 800;
                }
                .badge-result.correct { background: rgba(16, 185, 129, 0.15); color: #10b981; }
                .badge-result.incorrect { background: rgba(239, 68, 68, 0.15); color: #ef4444; }
                .p2-review-comparison {
                    display: flex;
                    gap: 15px;
                    font-size: 0.95rem;
                    color: var(--text-muted);
                }
                .text-green { color: #10b981; font-weight: 800; }
                .text-red { color: #ef4444; font-weight: 800; }
                .p2-review-prompt-box {
                    background: rgba(255, 255, 255, 0.03);
                    border: 1px solid rgba(255, 255, 255, 0.08);
                    padding: 16px 20px;
                    border-radius: 12px;
                    margin-bottom: 18px;
                }
                .prompt-en {
                    font-size: 1.15rem;
                    color: var(--text-main);
                    display: flex;
                    justify-content: space-between;
                    align-items: center;
                    gap: 10px;
                }
                .prompt-audio-bar {
                    margin-top: 12px;
                    padding: 8px 14px;
                    background: rgba(37, 99, 235, 0.08);
                    border: 1px solid rgba(59, 130, 246, 0.25);
                    border-radius: 12px;
                    display: flex;
                    align-items: center;
                    justify-content: space-between;
                    gap: 12px;
                    flex-wrap: wrap;
                }
                .prompt-audio-bar .audio-tag {
                    font-size: 0.85rem;
                    font-weight: 700;
                    color: #0284c7;
                    display: flex;
                    align-items: center;
                    gap: 6px;
                }
                .prompt-audio-bar audio {
                    height: 36px;
                    max-width: 380px;
                    width: 100%;
                    border-radius: 20px;
                    outline: none;
                }
                body.light-mode .prompt-audio-bar {
                    background: #f0f7ff;
                    border: 1px solid #bfdbfe;
                }
                body.light-mode .prompt-audio-bar .audio-tag {
                    color: #0284c7;
                }
                .prompt-vi {
                    margin-top: 8px;
                    color: #a855f7;
                    font-size: 1rem;
                }
                .p2-review-choices-container {
                    display: flex;
                    flex-direction: column;
                    gap: 10px;
                    margin-bottom: 20px;
                }
                .p2-review-opt {
                    display: flex;
                    align-items: flex-start;
                    gap: 15px;
                    padding: 12px 18px;
                    border-radius: 12px;
                    background: rgba(255, 255, 255, 0.02);
                    border: 1px solid rgba(255, 255, 255, 0.06);
                }
                .p2-review-opt.correct-opt {
                    background: rgba(16, 185, 129, 0.08);
                    border-color: rgba(16, 185, 129, 0.35);
                }
                .p2-review-opt.incorrect-opt {
                    background: rgba(239, 68, 68, 0.08);
                    border-color: rgba(239, 68, 68, 0.35);
                }
                .opt-label {
                    font-weight: 800;
                    color: var(--text-muted);
                    min-width: 28px;
                }
                .correct-opt .opt-label { color: #10b981; }
                .incorrect-opt .opt-label { color: #ef4444; }
                .opt-content { flex: 1; }
                .opt-en {
                    font-size: 1.05rem;
                    color: var(--text-main);
                    display: flex;
                    align-items: center;
                    gap: 10px;
                    flex-wrap: wrap;
                }
                .correct-tag {
                    font-size: 0.75rem;
                    background: #10b981;
                    color: white;
                    padding: 2px 8px;
                    border-radius: 4px;
                    font-weight: 700;
                }
                .opt-vi {
                    font-size: 0.95rem;
                    color: var(--text-muted);
                    font-style: italic;
                    margin-top: 4px;
                }
                .p2-review-explanation-card, .p2-review-vocab-card {
                    margin-top: 15px;
                    padding: 16px 20px;
                    border-radius: 12px;
                    background: rgba(0, 0, 0, 0.15);
                    border: 1px solid var(--border);
                }
                .p2-review-explanation-card h5, .p2-review-vocab-card h5 {
                    margin: 0 0 10px 0;
                    font-size: 0.95rem;
                    font-weight: 800;
                    color: #38bdf8;
                }
                .p2-review-vocab-card h5 { color: #10b981; }
                .p2-vocab-item {
                    font-size: 0.95rem;
                    margin-bottom: 6px;
                }
                .v-word { font-weight: 700; color: #0284c7; }
                .v-ipa { font-family: monospace; color: #94a3b8; font-size: 0.9em; margin: 0 4px; }
                .v-pos { color: #a855f7; font-style: italic; }
                .v-meaning { color: var(--text-main); margin-left: 4px; }
                .v-tts { cursor: pointer; margin-left: 6px; font-size: 1.05em; opacity: 0.6; }
                .v-tts:hover { opacity: 1; }
            </style>

            <div class="p2-review-wrapper">
                <!-- SCORE SUMMARY BANNER -->
                <div class="p2-score-banner">
                    <h2>KẾT QUẢ BÀI THI: ${testData.title}</h2>
                    <p style="color: ${badgeColor}; font-weight: 700; font-size: 1.1rem;">${performanceBadge}</p>
                    
                    <div class="p2-score-circle-group">
                        <div class="p2-score-stat-box">
                            <div class="p2-stat-num" style="color: ${badgeColor};">${correctCount} / 25</div>
                            <div class="p2-stat-label">Số câu đúng</div>
                        </div>
                        <div class="p2-score-stat-box">
                            <div class="p2-stat-num" style="color: #38bdf8;">${percent}%</div>
                            <div class="p2-stat-label">Tỷ lệ chính xác</div>
                        </div>
                    </div>

                    <div class="p2-banner-actions">
                        <button type="button" class="btn-retry-p2" onclick="window.retryP2Test('${testData.id}')">
                            <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/></svg>
                            LÀM LẠI ĐỀ THI
                        </button>
                    </div>
                </div>

                <!-- REVIEW QUESTIONS LIST -->
                <div class="p2-review-questions-list">
                    ${reviewQuestionsHtml}
                </div>
            </div>
        `;

        testContentAreaP2.innerHTML = html;
    }

    function loadSectionP2(sectionId, targetTab = "theory") {
        if (isContentLocked(2, sectionId)) {
            window.showPaywallModal(() => loadSectionP2(sectionId, targetTab), "Phần 02 hiện đang tạm khoá cho tài khoản của bạn. Vui lòng hoàn thành các bài học hiện tại hoặc liên hệ giáo viên để được mở thêm!");
            return;
        }
        
        state.part02ActiveSection = sectionId;
        
        if (part2ConceptsNavList) {
            const items = part2ConceptsNavList.querySelectorAll('.submenu-item');
            items.forEach(el => {
                const dataId = el.getAttribute('data-id');
                if (targetTab === "dictation" && dataId === sectionId + "_dictation") {
                    el.classList.add('active');
                } else if (targetTab !== "dictation" && dataId === sectionId) {
                    el.classList.add('active');
                } else {
                    el.classList.remove('active');
                }
                if (dataId === sectionId) {
                    if (breadParentP2) breadParentP2.textContent = "DẠNG CÂU HỎI";
                    if (breadCurrentP2) breadCurrentP2.textContent = el.textContent.replace(' 🔒', '');
                    if (panelTitleP2) panelTitleP2.textContent = el.textContent.replace(' 🔒', '');
                }
            });
        }
        
        if (!window.part02Data) {
            console.error("part02Data is not loaded");
            return;
        }
        
        const section = window.part02Data.find(s => s.id === sectionId);
        if (!section) return;
        
        // Show sections bar & configure buttons
        const panelSectionsBarP2 = document.getElementById("panel-sections-bar-p2");
        if (panelSectionsBarP2) panelSectionsBarP2.style.display = sectionId === "overview" ? "none" : "flex";
        if (secTestP2) secTestP2.classList.remove("active");
        const hasVocabP2 = (section.items || []).some(it => it.type === 'vocab_group' && it.words && it.words.length > 0);
        const hasExamplesP2 = sectionId !== "overview" && (section.items || []).some(it => it.type === 'example');
        if (secBtnTheoryP2) secBtnTheoryP2.classList.remove("hidden");
        if (secBtnVocabularyP2) secBtnVocabularyP2.classList.toggle("hidden", !hasVocabP2);
        if (secBtnExamplesP2) secBtnExamplesP2.classList.toggle("hidden", !hasExamplesP2);
        if (secBtnPracticeP2) secBtnPracticeP2.classList.add("hidden");
        if (secBtnDictationP2) {
            if (sectionId === "overview") {
                secBtnDictationP2.classList.add("hidden");
            } else {
                secBtnDictationP2.classList.remove("hidden");
            }
        }
        
        renderTheoryP2(section);
        renderVocabularyP2(section);
        renderExamplesP2(section);
        
        if (targetTab === "dictation" && secBtnDictationP2 && sectionId !== "overview") {
            secBtnDictationP2.click();
        } else if (targetTab === "vocabulary" && secBtnVocabularyP2 && hasVocabP2) {
            secBtnVocabularyP2.click();
        } else if (targetTab === "examples" && secBtnExamplesP2 && hasExamplesP2) {
            secBtnExamplesP2.click();
        } else if (secBtnTheoryP2) {
            secBtnTheoryP2.click();
        }
    }

    function renderTheoryP2(section) {
        if (!theoryContentAreaP2) return;
        
        let html = `
            <style>
                .p2-hero {
                    background: linear-gradient(135deg, #f0f9ff 0%, #e0f2fe 100%);
                    color: #0f172a; padding: 35px 40px; border-radius: 20px; position: relative; overflow: hidden;
                    box-shadow: 0 4px 15px rgba(0,0,0,0.04); margin-bottom: 30px; border: 1px solid #bae6fd;
                }
                .p2-hero-title { font-size: 2rem; font-weight: 800; margin-bottom: 10px; color: #0284c7; letter-spacing: -0.02em; }
                .p2-hero-subtitle { font-size: 1.05rem; color: #475569; line-height: 1.6; max-width: 700px; }
                
                .p2-theory-card {
                    background: #ffffff; border: 1px solid #e2e8f0; padding: 28px 32px; border-radius: 16px;
                    box-shadow: 0 2px 8px rgba(0,0,0,0.03); margin-bottom: 24px;
                }
                .p2-theory-title {
                    font-size: 1.3rem; font-weight: 800; color: #0f172a; margin-bottom: 20px; display: flex; align-items: flex-start; gap: 14px;
                }
                .p2-theory-title .icon {
                    width: 38px; height: 38px; min-width: 38px; flex-shrink: 0; background: #eff6ff; color: var(--accent-ink);
                    border-radius: 10px; display: flex; align-items: center; justify-content: center;
                    border: 1px solid #dbeafe; margin-top: 2px;
                }
                .p2-theory-title .p2-title-text {
                    flex: 1; font-size: 1.25rem; font-weight: 800; color: #0f172a; line-height: 1.5;
                }
                .p2-theory-content { display: flex; flex-direction: column; gap: 10px; }
                .p2-text-line { font-size: 1.12rem; color: #334155; line-height: 1.8; margin: 4px 0; }
                .p2-subheading-line {
                    font-size: 1.18rem; font-weight: 800; color: #6d28d9;
                    background: #f5f3ff; border-left: 4px solid #7c3aed;
                    padding: 10px 16px; border-radius: 8px; margin: 16px 0 8px 0;
                    box-shadow: 0 1px 4px rgba(124, 58, 237, 0.06);
                }
                .p2-text-highlight {
                    color: #0369a1; font-weight: 600; background: #f0f9ff;
                    padding: 14px 18px; border-radius: 12px; border-left: 4px solid #0284c7;
                    font-size: 1.1rem; line-height: 1.8; margin: 8px 0;
                }

                /* PURPOSE GRID & CARDS (FOR P2 SUGGESTIONS & INVITATIONS) */
                .p2-purpose-grid {
                    display: grid;
                    grid-template-columns: repeat(auto-fit, minmax(240px, 1fr));
                    gap: 16px;
                    margin: 16px 0;
                }
                .p2-purpose-card {
                    background: #ffffff;
                    border-radius: 14px;
                    padding: 18px 20px;
                    border: 1.5px solid #e2e8f0;
                    box-shadow: 0 2px 8px rgba(0,0,0,0.03);
                    transition: all 0.25s ease;
                    display: flex;
                    flex-direction: column;
                    gap: 8px;
                    position: relative;
                    overflow: hidden;
                }
                .p2-purpose-card::before {
                    content: '';
                    position: absolute;
                    top: 0;
                    left: 0;
                    width: 5px;
                    height: 100%;
                }
                .p2-purpose-card:hover {
                    transform: translateY(-2px);
                    box-shadow: 0 6px 18px rgba(0,0,0,0.06);
                }
                .p2-card-blue { border-color: #bfdbfe; background: linear-gradient(180deg, #ffffff 0%, #eff6ff 100%); }
                .p2-card-blue::before { background: var(--accent-ink); }
                .p2-card-green { border-color: #bbf7d0; background: linear-gradient(180deg, #ffffff 0%, #f0fdf4 100%); }
                .p2-card-green::before { background: #16a34a; }
                .p2-card-purple { border-color: #ddd6fe; background: linear-gradient(180deg, #ffffff 0%, #faf5ff 100%); }
                .p2-card-purple::before { background: #8b5cf6; }
                .p2-card-amber { border-color: #fde68a; background: linear-gradient(180deg, #ffffff 0%, #fffbeb 100%); }
                .p2-card-amber::before { background: #f59e0b; }
                
                .p2-purpose-header {
                    display: flex;
                    align-items: center;
                    gap: 10px;
                }
                .p2-purpose-icon {
                    font-size: 1.3rem;
                    width: 36px;
                    height: 36px;
                    min-width: 36px;
                    border-radius: 10px;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    background: #ffffff;
                    box-shadow: 0 2px 6px rgba(0,0,0,0.06);
                    border: 1px solid rgba(0,0,0,0.05);
                }
                .p2-purpose-title {
                    font-weight: 800;
                    font-size: 1.05rem;
                    color: #0f172a;
                }
                .p2-purpose-desc {
                    font-size: 0.95rem;
                    color: #475569;
                    line-height: 1.5;
                }
                .p2-purpose-examples {
                    font-size: 0.88rem;
                    font-weight: 600;
                    background: rgba(255,255,255,0.9);
                    padding: 6px 10px;
                    border-radius: 8px;
                    color: #0369a1;
                    border: 1px dashed rgba(2, 132, 199, 0.35);
                    margin-top: 4px;
                }
                
                .p2-note-box {
                    background: linear-gradient(135deg, #f0f9ff 0%, #e0f2fe 100%);
                    border: 1.5px solid #7dd3fc;
                    border-radius: 12px;
                    padding: 16px 20px;
                    margin-top: 14px;
                    display: flex;
                    align-items: flex-start;
                    gap: 12px;
                }
                .p2-note-icon {
                    font-size: 1.3rem;
                    flex-shrink: 0;
                    margin-top: 2px;
                }
                .p2-note-content {
                    font-size: 1rem;
                    color: #0c4a6e;
                    line-height: 1.6;
                }
                .p2-note-content strong {
                    color: #0369a1;
                }
                
                /* IN-LINE VOCABULARY BOX */
                .p2-vocab-box {
                    background: #ffffff; border: 1.5px solid #bbf7d0; padding: 24px 28px; border-radius: 16px;
                    margin-bottom: 24px; box-shadow: 0 4px 12px rgba(16, 185, 129, 0.05);
                }
                .p2-vocab-box-header {
                    font-size: 1.15rem; font-weight: 800; color: #059669; margin-bottom: 16px;
                    display: flex; align-items: center; gap: 10px; text-transform: uppercase; letter-spacing: 0.5px;
                }
                .p2-vocab-list { display: flex; flex-direction: column; gap: 8px; }
                .p2-vocab-item {
                    padding: 10px 14px; border-radius: 10px; background: #f8fafc; border: 1px solid #f1f5f9;
                    display: flex; align-items: center; flex-wrap: wrap; gap: 10px; font-size: 1.05rem;
                    transition: all 0.2s ease;
                }
                .p2-vocab-item:hover { background: #f0fdf4; border-color: #bbf7d0; }
                .p2-vocab-en { font-weight: 700; color: #0284c7; min-width: 140px; }
                .p2-vocab-ipa { color: #64748b; font-family: monospace; font-size: 0.95rem; }
                .p2-vocab-pos { color: #8b5cf6; font-style: italic; font-size: 0.95rem; }
                .p2-vocab-vi { color: #1e293b; font-weight: 500; }
                .p2-vocab-tts {
                    cursor: pointer; margin-left: auto; font-size: 1.2rem; opacity: 0.7; transition: transform 0.15s, opacity 0.15s;
                    user-select: none; padding: 2px 6px; border-radius: 6px;
                }
                .p2-vocab-tts:hover { opacity: 1; transform: scale(1.2); }
                
                /* IN-LINE PRONOUNS / CUSTOM TABLE CARD */
                .p2-table-card {
                    background: #ffffff; border: 1.5px solid #c7d2fe; padding: 24px 28px; border-radius: 16px;
                    margin-bottom: 24px; box-shadow: 0 4px 14px rgba(99, 102, 241, 0.05); overflow-x: auto;
                }
                .p2-table-header {
                    font-size: 1.15rem; font-weight: 800; color: #4338ca; margin-bottom: 16px;
                    display: flex; align-items: center; gap: 10px; text-transform: uppercase; letter-spacing: 0.5px;
                }
                .p2-custom-table {
                    width: 100%; border-collapse: separate; border-spacing: 0; border-radius: 12px; overflow: hidden;
                    border: 1px solid #e2e8f0; font-size: 1.05rem;
                }
                .p2-custom-table th {
                    background: #f1f5f9; color: #334155; font-weight: 700; padding: 12px 18px;
                    text-align: left; border-bottom: 2px solid #cbd5e1;
                }
                .p2-custom-table td {
                    padding: 12px 18px; border-bottom: 1px solid #f1f5f9; color: #334155; vertical-align: middle;
                }
                .p2-custom-table tr:last-child td { border-bottom: none; }
                .p2-custom-table tr:hover td { background: #f8fafc; }
                .p2-table-word {
                    font-weight: 700; color: #0284c7; display: inline-flex; align-items: center; gap: 6px;
                }
                
                /* IN-LINE EXAMPLE CARD */
                .p2-ex-card {
                    background: #ffffff; border: 2px solid #e0e7ff; padding: 28px 32px; border-radius: 16px;
                    margin-bottom: 24px; box-shadow: 0 4px 14px rgba(99, 102, 241, 0.06);
                }
                .p2-ex-badge {
                    display: inline-flex; align-items: center; gap: 6px; padding: 4px 12px;
                    background: #eef2ff; color: #4f46e5; border-radius: 20px; font-size: 0.85rem; font-weight: 800;
                    margin-bottom: 16px; border: 1px solid #c7d2fe;
                }
                .p2-audio-player { text-align: center; margin: 15px 0 22px 0; }
                .p2-play-btn {
                    background: linear-gradient(135deg, #0284c7, #0369a1); color: white; border: none;
                    padding: 12px 28px; border-radius: 50px; font-size: 1.05rem; font-weight: 700;
                    cursor: pointer; display: inline-flex; align-items: center; gap: 8px;
                    box-shadow: 0 4px 12px rgba(2, 132, 199, 0.25); transition: all 0.2s ease;
                }
                .p2-play-btn:hover { transform: translateY(-2px); box-shadow: 0 6px 16px rgba(2, 132, 199, 0.35); }
                
                .p2-interactive-buttons { display: flex; justify-content: center; gap: 16px; margin-bottom: 18px; }
                .p2-interactive-btn {
                    background: #f8fafc; border: 2px solid #cbd5e1; color: #334155; width: 56px; height: 56px; border-radius: 50%;
                    font-size: 1.25rem; font-weight: 800; cursor: pointer; transition: all 0.2s cubic-bezier(0.4, 0, 0.2, 1);
                    display: flex; align-items: center; justify-content: center;
                }
                .p2-interactive-btn:hover { background: #e0f2fe; border-color: #0284c7; color: #0284c7; transform: scale(1.08); }
                .p2-interactive-btn.correct { background: #16a34a; border-color: #15803d; color: white; transform: scale(1.1); box-shadow: 0 0 14px rgba(22, 163, 74, 0.4); }
                .p2-interactive-btn.incorrect { background: #dc2626; border-color: #b91c1c; color: white; transform: scale(0.95); opacity: 0.85; }
                
                .p2-ex-transcript { margin-top: 20px; padding-top: 18px; border-top: 1.5px dashed #cbd5e1; display: none; width: 100%; text-align: left; }
                .p2-ex-q-text { font-size: 1.15rem; font-weight: 700; color: #0f172a; margin-bottom: 4px; line-height: 1.5; }
                .p2-ex-q-vi { font-size: 1rem; color: var(--accent-ink); margin-bottom: 16px; line-height: 1.5; font-style: italic; font-weight: 600; }
                .p2-ex-choices { display: flex; flex-direction: column; gap: 10px; }
                .p2-ex-choice-row {
                    padding: 12px 18px; border-radius: 12px; background: #f8fafc; border: 1.5px solid #e2e8f0; transition: all 0.2s ease;
                }
                .p2-ex-choice-row.highlight-correct { background: #ecfdf5 !important; border-color: #86efac !important; box-shadow: 0 2px 10px rgba(16, 185, 129, 0.12); }
                .p2-ex-choice-en { font-size: 1.05rem; color: #334155; line-height: 1.5; }
                .p2-ex-choice-row.highlight-correct .p2-ex-choice-en { color: #065f46; font-weight: 700; }
                .p2-ex-choice-vi { font-size: 0.94rem; color: #64748b; margin-top: 4px; line-height: 1.45; font-style: italic; padding-left: 20px; }
                .p2-ex-choice-row.highlight-correct .p2-ex-choice-vi { color: #047857; font-weight: 500; }
                .p2-ex-explanation {
                    margin-top: 18px; padding: 16px 20px; border-radius: 12px; background: linear-gradient(135deg, #eff6ff 0%, #f0fdf4 100%);
                    border: 1.5px solid #bfdbfe; color: #1e3a8a; box-shadow: 0 2px 10px rgba(37, 99, 235, 0.05); text-align: left;
                }
                .p2-ex-explain-badge { font-size: 0.78rem; font-weight: 800; color: var(--accent-ink); letter-spacing: 0.05em; text-transform: uppercase; margin-bottom: 6px; }
                .p2-ex-explain-content { font-size: 0.95rem; line-height: 1.6; color: #1e293b; }
            </style>
        `;
        
        // Ensure checkP2ExampleAnswer exists
        if (!window.checkP2ExampleAnswer) {
            window.checkP2ExampleAnswer = function(exId, selectedKey, correctKey) {
                const card = document.getElementById(exId);
                if (!card) return;

                const isCorrect = (selectedKey === correctKey);
                if (isCorrect) {
                    if (window.SoundEffects) window.SoundEffects.playCorrect();
                } else {
                    if (window.SoundEffects) window.SoundEffects.playWrong();
                }

                card.querySelectorAll('.p2-interactive-btn').forEach(btn => {
                    btn.style.pointerEvents = 'none';
                    if (btn.id === `btn-${exId}-${correctKey}`) btn.classList.add('correct');
                    else if (btn.id === `btn-${exId}-${selectedKey}` && selectedKey !== correctKey) btn.classList.add('incorrect');
                });
                const transcript = card.querySelector('.p2-ex-transcript');
                if (transcript) {
                    transcript.style.display = 'block';
                    transcript.style.animation = 'fadeIn 0.35s ease forwards';
                }
                const correctChoice = document.getElementById(`choice-${exId}-${correctKey}`);
                if (correctChoice) correctChoice.classList.add('highlight-correct');
            };
        }
        
        // Render sequential items if available (New format for Information Questions)
        if (section.items && section.items.length > 0) {
            let exCounter = 1;
            
            // Normalize items to split any theory cards that contain sub-sections (e.g. 1.1, 1.2, 2.1, etc.)
            const normalizedItems = [];
            section.items.forEach(item => {
                if (item.type === 'theory' && Array.isArray(item.text) && item.text.length > 1) {
                    let currentLines = [];
                    item.text.forEach((line, idx) => {
                        const raw = line.replace(/<[^>]+>/g, '').trim();
                        const isSubHeader = (idx > 0) && (/^\d+\.\d+(\.|\s|$)/.test(raw) || ((line.includes('#7c3aed') || line.includes('#dc2626')) && /^\d+\.\d+/.test(raw)));
                        if (isSubHeader && currentLines.length > 0) {
                            normalizedItems.push({
                                ...item,
                                text: currentLines
                            });
                            currentLines = [line];
                        } else {
                            currentLines.push(line);
                        }
                    });
                    if (currentLines.length > 0) {
                        normalizedItems.push({
                            ...item,
                            text: currentLines
                        });
                    }
                } else {
                    normalizedItems.push(item);
                }
            });
            
            normalizedItems.forEach(item => {
                if (item.type === 'theory') {
                    if (!item.text || item.text.length === 0) return;
                    
                    let titleHtml = '';
                    let contentLines = item.text;
                    
                    const firstLine = (item.text[0] || '').trim();
                    const rawFirstLine = firstLine.replace(/<[^>]+>/g, '').trim();
                    const isMainTitle = (/^\d+(\.\d+)?(\.|\s|$)/.test(rawFirstLine) || /^[A-Z\s]{4,}/.test(rawFirstLine) || firstLine.includes('#dc2626') || firstLine.includes('#7c3aed'))
                                        && !rawFirstLine.startsWith('+')
                                        && !rawFirstLine.startsWith('-')
                                        && !rawFirstLine.startsWith('👉')
                                        && !rawFirstLine.toLowerCase().startsWith('ex:')
                                        && !rawFirstLine.toLowerCase().startsWith('ví dụ')
                                        && !rawFirstLine.toLowerCase().startsWith('<img');
                    
                    if (isMainTitle) {
                        titleHtml = `
                            <div class="p2-theory-title">
                                <div class="icon"><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"/></svg></div>
                                <div class="p2-title-text">${firstLine}</div>
                            </div>
                        `;
                        contentLines = item.text.slice(1);
                    }
                    
                    let listHtml = '';
                    contentLines.forEach(line => {
                        const rawText = line.replace(/<[^>]+>/g, '').trim();
                        if (line.startsWith('👉') || rawText.toLowerCase().includes('ví dụ') || rawText.toLowerCase().includes('ví dụ:')) {
                            listHtml += `<div class="p2-text-highlight">${line.replace('👉', '').trim()}</div>`;
                        } else if (line.trim().toLowerCase().startsWith('<img') || line.trim().toLowerCase().startsWith('<div') || line.trim().toLowerCase().startsWith('<table') || line.trim().toLowerCase().startsWith('<ul') || line.trim().toLowerCase().startsWith('<ol') || line.trim().toLowerCase().startsWith('<p')) {
                            listHtml += line;
                        } else if (/^\d+\.\d+/.test(rawText) || line.includes('#7c3aed') || line.includes('#7030A0')) {
                            listHtml += `<div class="p2-subheading-line">${line}</div>`;
                        } else {
                            listHtml += `<p class="p2-text-line">${line}</p>`;
                        }
                    });
                    
                    html += `
                        <div class="p2-theory-card">
                            ${titleHtml}
                            <div class="p2-theory-content">${listHtml}</div>
                        </div>
                    `;
                } else if (item.type === 'table') {
                    let rowsHtml = item.rows.map(r => `
                        <tr>
                            <td>
                                <span class="p2-table-word">${r.col1}</span>
                                <span class="p2-vocab-tts" onclick="playTTS(this.dataset.text, event)" data-text="${r.col1.replace(/"/g, '&quot;')}" title="Nghe đọc">🔊</span>
                            </td>
                            <td>
                                <span class="p2-table-word">${r.col2}</span>
                                <span class="p2-vocab-tts" onclick="playTTS(this.dataset.text, event)" data-text="${r.col2.replace(/"/g, '&quot;')}" title="Nghe đọc">🔊</span>
                            </td>
                            <td style="color: #334155; font-weight: 500;">${r.vi}</td>
                        </tr>
                    `).join('');
                    
                    html += `
                        <div class="p2-table-card">
                            <div class="p2-table-header">
                                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M3 3h18v18H3zM3 9h18M3 15h18M9 3v18M15 3v18"/></svg>
                                ${item.title}
                            </div>
                            <table class="p2-custom-table">
                                <thead>
                                    <tr>
                                        <th>${item.headers[0]}</th>
                                        <th>${item.headers[1]}</th>
                                        <th>${item.headers[2]}</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    ${rowsHtml}
                                </tbody>
                            </table>
                        </div>
                    `;
                }
            });
        } else if (section.theory && section.theory.length > 0) {
            // Fallback for other sections
            section.theory.forEach(t => {
                if (!t.text || t.text.length === 0) return;
                let titleHtml = `<div class="p2-theory-title"><div class="icon"><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2"><path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"/></svg></div>${t.text[0]}</div>`;
                let listHtml = t.text.slice(1).map(line => `<p class="p2-text-line">${line}</p>`).join('');
                html += `<div class="p2-theory-card">${titleHtml}<div class="p2-theory-content">${listHtml}</div></div>`;
            });
        } else {
            html += "<p style='color: #64748b; padding: 20px;'>Nội dung đang được cập nhật...</p>";
        }
        
        theoryContentAreaP2.innerHTML = html;
    }

    function renderVocabularyP2(section) {
        if (!vocabularyContentAreaP2) return;
        const groups = (section.items || []).filter(it => it.type === 'vocab_group' && it.words && it.words.length > 0);
        if (groups.length === 0) {
            vocabularyContentAreaP2.innerHTML = "<p style='color: var(--text-muted); padding: 20px; text-align: center;'>Mục này chưa có danh sách từ vựng riêng.</p>";
            return;
        }
        vocabularyContentAreaP2.innerHTML = groups.map(item => {
            const wordsHtml = item.words.map(w => `
                <div class="p2-vocab-item">
                    <span class="p2-vocab-en">${w.en}</span>
                    ${w.ipa ? `<span class="p2-vocab-ipa">${w.ipa}</span>` : ''}
                    <span class="p2-vocab-vi">: ${w.vi}</span>
                    <span class="p2-vocab-tts" onclick="playTTS(this.dataset.text, event)" data-text="${w.en.replace(/"/g, '&quot;')}" title="Nghe phát âm">🔊</span>
                </div>
            `).join('');
            return `
                <div class="p2-vocab-box">
                    <div class="p2-vocab-box-header" style="color: var(--accent-ink);">
                        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H20v20H6.5a2.5 2.5 0 0 1 0-5H20"/></svg>
                        ${item.title || 'TỪ VỰNG TRỌNG TÂM'} (${item.words.length} TỪ)
                    </div>
                    <div class="p2-vocab-list">${wordsHtml}</div>
                </div>
            `;
        }).join('');
    }

    function renderExamplesP2(section) {
        if (!examplesContentAreaP2) return;
        const examples = (section.items || []).filter(it => it.type === 'example');
        if (examples.length === 0) {
            examplesContentAreaP2.innerHTML = "<p style='color: var(--text-muted); padding: 20px; text-align: center;'>Mục này chưa có ví dụ minh hoạ.</p>";
            return;
        }
        let exCounter = 1;
        examplesContentAreaP2.innerHTML = examples.map(item => {
            const exId = `p2-ex-${section.id}-${exCounter}`;
            const correctAns = item.answer || 'B';
            const trans = (window.part02ExamplesTranslations && window.part02ExamplesTranslations[item.slide_index]) || {};
            const qVi = item.vietnamese_question || trans.q_vi || '';
            const choicesVi = item.vietnamese_choices || trans.choices_vi || {};
            const explain = item.explanation || trans.explain || '';

            const audioHtml = item.audio ? `
                <div class="p2-audio-player">
                    <audio id="audio-${exId}" src="${item.audio}" preload="none"></audio>
                    <button class="p2-play-btn" onclick="const a=document.getElementById('audio-${exId}'); if(a.paused){a.play(); this.innerHTML='<svg width=\\'18\\' height=\\'18\\' viewBox=\\'0 0 24 24\\' fill=\\'currentColor\\'><path d=\\'M6 19h4V5H6v14zm8-14v14h4V5h-4z\\'/></svg> Tạm dừng';}else{a.pause(); this.innerHTML='<svg width=\\'18\\' height=\\'18\\' viewBox=\\'0 0 24 24\\' fill=\\'currentColor\\'><path d=\\'M8 5v14l11-7z\\'/></svg> Nghe audio ví dụ ${exCounter}';}">
                        <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor"><path d="M8 5v14l11-7z"/></svg> 
                        Nghe audio ví dụ ${exCounter}
                    </button>
                </div>
            ` : '';

            let interactiveButtons = '<div class="p2-interactive-buttons">';
            let choicesHtml = '<div class="p2-ex-choices">';
            if (item.choices) {
                const wrapExP2 = (txt, li) => (item.audio && window.clickableTranscript && txt)
                    ? window.clickableTranscript.wrapLineHtml(txt, "", item.audio, li, "part02")
                    : (txt || "");
                ['A', 'B', 'C'].forEach((key, ki) => {
                    if (item.choices[key]) {
                        interactiveButtons += `<button class="p2-interactive-btn" id="btn-${exId}-${key}" onclick="window.checkP2ExampleAnswer('${exId}', '${key}', '${correctAns}')">${key}</button>`;
                        const viChoiceText = choicesVi[key] ? `<div class="p2-ex-choice-vi"><em>${choicesVi[key]}</em></div>` : '';
                        choicesHtml += `
                            <div class="p2-ex-choice-row" id="choice-${exId}-${key}">
                                <div class="p2-ex-choice-en"><strong>(${key})</strong> ${wrapExP2(item.choices[key], ki + 1)}</div>
                                ${viChoiceText}
                            </div>
                        `;
                    }
                });
            }
            interactiveButtons += '</div>';
            choicesHtml += '</div>';

            const qViHtml = qVi ? `<div class="p2-ex-q-vi">🇻🇳 <em>${qVi}</em></div>` : '';
            const explainHtml = explain ? `
                <div class="p2-ex-explanation">
                    <div class="p2-ex-explain-badge">💡 GIẢI THÍCH CHI TIẾT & BẪY CẦN TRÁNH</div>
                    <div class="p2-ex-explain-content">${explain}</div>
                </div>
            ` : '';

            const cardHtml = `
                <div class="p2-ex-card" id="${exId}">
                    <div class="p2-ex-badge">VÍ DỤ THỰC HÀNH ${exCounter}</div>
                    ${audioHtml}
                    ${interactiveButtons}
                    <div class="p2-ex-transcript" id="transcript-${exId}">
                        <div class="p2-ex-q-text"><strong>Câu hỏi:</strong> ${(item.audio && window.clickableTranscript) ? window.clickableTranscript.wrapLineHtml((item.question || '').replace(/^EXAMPLE \d+:\s*/i, ''), "", item.audio, 0, "part02") : (item.question || '').replace(/^EXAMPLE \d+:\s*/i, '')}</div>
                        ${qViHtml}
                        ${choicesHtml}
                        ${explainHtml}
                    </div>
                </div>
            `;
            exCounter++;
            return cardHtml;
        }).join('');
    }

    if (secBtnTheoryP2) {
        secBtnTheoryP2.addEventListener("click", () => {
            document.querySelectorAll('.panel-section-btn-p2').forEach(b => b.classList.remove('active'));
            document.querySelectorAll('.panel-content-p2').forEach(c => c.classList.remove('active'));
            secBtnTheoryP2.classList.add('active');
            if(secTheoryP2) secTheoryP2.classList.add('active');
        });
    }

    if (secBtnVocabularyP2) {
        secBtnVocabularyP2.addEventListener("click", () => {
            document.querySelectorAll('.panel-section-btn-p2').forEach(b => b.classList.remove('active'));
            document.querySelectorAll('.panel-content-p2').forEach(c => c.classList.remove('active'));
            secBtnVocabularyP2.classList.add('active');
            if(secVocabularyP2) secVocabularyP2.classList.add('active');
        });
    }
    
    if (secBtnExamplesP2) {
        secBtnExamplesP2.addEventListener("click", () => {
            document.querySelectorAll('.panel-section-btn-p2').forEach(b => b.classList.remove('active'));
            document.querySelectorAll('.panel-content-p2').forEach(c => c.classList.remove('active'));
            secBtnExamplesP2.classList.add('active');
            if(secExamplesP2) secExamplesP2.classList.add('active');
        });
    }

    if (secBtnDictationP2) {
        secBtnDictationP2.addEventListener("click", () => {
            document.querySelectorAll('.panel-section-btn-p2').forEach(b => b.classList.remove('active'));
            document.querySelectorAll('.panel-content-p2').forEach(c => c.classList.remove('active'));
            secBtnDictationP2.classList.add('active');
            if(secDictationP2) secDictationP2.classList.add('active');
            const section = window.part02Data ? window.part02Data.find(s => s.id === state.part02ActiveSection) : null;
            renderDictationP2(section);
        });
    }

// ================= PART 04 FUNCTIONS =================

    
    function loadSectionP1(sectionId, targetTab = 'theory') {
        if (isContentLocked(1, sectionId)) {
            window.showPaywallModal(() => loadSectionP1(sectionId, targetTab), "Phần học này hiện đang tạm khoá cho tài khoản của bạn. Vui lòng hoàn thành các bài học hiện tại hoặc liên hệ giáo viên để được mở thêm!");
            return;
        }
        if (!window.part01Data) return;
        const sectionData = window.part01Data.find(s => s.id === sectionId);
        if (!sectionData) return;

        state.part01ActiveSection = sectionId;
        state.part01ActiveTab = targetTab;
        
        const supportedTraBaiSections = ['dang_01', 'dang_02', 'dang_03'];
        const hasTraBai = supportedTraBaiSections.includes(sectionId);
        const p1DictationList = window.part01DictationData ? window.part01DictationData[sectionId] : null;
        const hasDictation = (p1DictationList && p1DictationList.length > 0);
        const dictationCount = hasDictation ? p1DictationList.length : 0;

        // Update active in submenu
        document.querySelectorAll(".submenu-item").forEach(item => {
            const dataId = item.getAttribute("data-id");
            const trabaiId = sectionId + "_trabai";
            const dictationId = sectionId + "_dictation";
            if (targetTab === "trabai" && dataId === trabaiId) {
                item.classList.add("active");
            } else if (targetTab === "dictation" && dataId === dictationId) {
                item.classList.add("active");
            } else if (targetTab !== "trabai" && targetTab !== "dictation" && dataId === sectionId) {
                item.classList.add("active");
            } else {
                item.classList.remove("active");
            }
            if (item.classList.contains("active")) {
                let parentSubmenu = item.closest(".part1-collapsible-submenu");
                if (parentSubmenu) {
                    parentSubmenu.style.display = "block";
                    if (part1ExpandIcon) part1ExpandIcon.innerHTML = `<svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m18 15-6-6-6 6"/></svg>`;
                }
            }
        });

        // Tabs HTML for sections with Trả bài or Dictation
        let tabsHtml = '';
        if (hasTraBai) {
            const vocabData = window.getPart01TraBaiData ? window.getPart01TraBaiData(sectionId) : [];
            const vocabCount = vocabData.length;
            const slidesCount = sectionData.theory ? sectionData.theory.length : 0;
            tabsHtml = `
                <div class="p1-nav-tabs">
                    <button type="button" id="p1-tab-btn-theory" class="p1-tab-nav-btn ${targetTab === 'theory' ? 'active' : ''}" onclick="window.switchPart01Tab('theory')">
                        <span style="font-size: 1.15rem;">📑</span> BÀI GIẢNG & THỰC HÀNH (${slidesCount} SLIDES)
                    </button>
                    <button type="button" id="p1-tab-btn-trabai" class="p1-tab-nav-btn ${targetTab === 'trabai' ? 'active' : ''}" onclick="window.switchPart01Tab('trabai')">
                        <span style="font-size: 1.15rem;">🎯</span> TRẢ BÀI TỪ VỰNG (${vocabCount} CỤM)
                    </button>
                    ${hasDictation ? `
                    <button type="button" id="p1-tab-btn-dictation" class="p1-tab-nav-btn ${targetTab === 'dictation' ? 'active' : ''}" onclick="window.switchPart01Tab('dictation')">
                        <span style="font-size: 1.15rem;">🎧</span> NGHE CHÉP CHÍNH TẢ (${dictationCount} CÂU)
                    </button>
                    ` : ''}
                </div>
            `;
        } else if (sectionData.type === 'test' && hasDictation) {
            tabsHtml = `
                <div class="p1-nav-tabs">
                    <button type="button" id="p1-tab-btn-theory" class="p1-tab-nav-btn ${targetTab === 'theory' || targetTab === 'test' ? 'active' : ''}" onclick="window.switchPart01Tab('theory')">
                        <span style="font-size: 1.15rem;">📝</span> BÀI TEST ETS (6 CÂU)
                    </button>
                    <button type="button" id="p1-tab-btn-dictation" class="p1-tab-nav-btn ${targetTab === 'dictation' ? 'active' : ''}" onclick="window.switchPart01Tab('dictation')">
                        <span style="font-size: 1.15rem;">🎧</span> NGHE CHÉP CHÍNH TẢ (${dictationCount} CÂU)
                    </button>
                </div>
            `;
        }

        // Setup Header
        const showTabs = hasTraBai || (sectionData.type === 'test' && hasDictation);
        part1Panel.innerHTML = `
            <div class="panel-header" style="padding-bottom: ${showTabs ? '0' : '20px'};">
                <div class="breadcrumbs">
                    <span>PART 01: PHOTOGRAPHS</span> &nbsp;/&nbsp; <span>${sectionData.type === 'test' ? 'LUYỆN TẬP ETS 2024' : (sectionData.id === 'overview' ? 'TỔNG QUAN' : 'DẠNG CÂU HỎI')}</span>
                    ${targetTab === 'trabai' ? ' &nbsp;/&nbsp; <span style="color: #f59e0b; font-weight: 700;">TRẢ BÀI TỪ VỰNG</span>' : (targetTab === 'dictation' ? ' &nbsp;/&nbsp; <span style="color: var(--accent-ink); font-weight: 700;">NGHE CHÉP CHÍNH TẢ</span>' : '')}
                </div>
                <h3 id="panel-title-p1">${sectionData.title}</h3>
                ${tabsHtml}
            </div>
            <div id="p1-content-area" style="padding: 24px;"></div>
        `;
        
        const contentArea = document.getElementById("p1-content-area");

        if (targetTab === 'dictation' && hasDictation) {
            renderDictationP1(contentArea, sectionId);
        } else if (hasTraBai && targetTab === 'trabai') {
            renderTraBaiP1(contentArea, sectionId);
        } else if (sectionData.type === "theory" || sectionData.type === "overview") {
            state.part01SlidesData = sectionData.theory || [];
            state.part01TotalSlides = state.part01SlidesData.length;
            if (!state.part01CurrentSlide) state.part01CurrentSlide = 1;
            renderTheoryP1(contentArea);
        } else if (sectionData.type === "test") {
            renderTestP1(sectionData, contentArea);
        }
    }
    window.loadSectionP1 = loadSectionP1;

    window.switchPart01Tab = function(tabName) {
        state.part01ActiveTab = tabName;
        const currentSec = state.part01ActiveSection || 'dang_01';
        const trabaiId = currentSec + "_trabai";
        const dictationId = currentSec + "_dictation";
        const contentArea = document.getElementById("p1-content-area");
        const theoryBtn = document.getElementById("p1-tab-btn-theory");
        const trabaiBtn = document.getElementById("p1-tab-btn-trabai");
        const dictationBtn = document.getElementById("p1-tab-btn-dictation");
        
        [theoryBtn, trabaiBtn, dictationBtn].forEach(b => { if (b) b.classList.remove("active"); });

        document.querySelectorAll(".submenu-item").forEach(item => {
            const did = item.getAttribute("data-id");
            if (tabName === 'trabai') {
                if (did === trabaiId) item.classList.add("active");
                else item.classList.remove("active");
            } else if (tabName === 'dictation') {
                if (did === dictationId) item.classList.add("active");
                else item.classList.remove("active");
            } else {
                if (did === currentSec) item.classList.add("active");
                else item.classList.remove("active");
            }
        });
        
        if (tabName === 'trabai') {
            if (trabaiBtn) trabaiBtn.classList.add("active");
            if (contentArea) renderTraBaiP1(contentArea, currentSec);
        } else if (tabName === 'dictation') {
            if (dictationBtn) dictationBtn.classList.add("active");
            if (contentArea) renderDictationP1(contentArea, currentSec);
        } else {
            if (theoryBtn) theoryBtn.classList.add("active");
            const sectionData = window.part01Data ? window.part01Data.find(s => s.id === currentSec) : null;
            if (sectionData && sectionData.type === 'test') {
                if (contentArea) renderTestP1(sectionData, contentArea);
            } else {
                if (contentArea) renderTheoryP1(contentArea);
            }
        }
    };

    function renderTheoryP1(container) {
        if (!state.part01SlidesData || state.part01SlidesData.length === 0) {
            container.innerHTML = "<p>Nội dung đang được cập nhật...</p>";
            return;
        }

        // Generate slide carousel UI
        container.innerHTML = `
            <div class="ppt-slide-container">
                <div class="ppt-header">
                    ${state.part01ActiveSection === 'overview' ? 'TỔNG QUAN PHẦN 01: PHOTOGRAPHS' : 'LÝ THUYẾT'}
                </div>
                <div class="ppt-content" id="p1-slide-content">
                    <!-- Slide content rendered here -->
                </div>
                <div class="ppt-audio-bar" id="p1-slide-audio-bar">
                    <div id="p1-slide-audio-container"></div>
                </div>
                <div class="ppt-nav">
                    <button id="p1-slide-prev" class="ppt-nav-btn">
                        <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="m15 18-6-6 6-6"/></svg> LÙI LẠI
                    </button>
                    <div style="font-weight: 700; color: #64748b; font-size: 1.05rem; letter-spacing: 0.05em; display: flex; align-items: center;">
                        SLIDE &nbsp;<select id="p1-slide-select" style="padding: 4px 8px; border-radius: 6px; border: 1px solid #cbd5e1; font-weight: bold; color: #0f172a; font-size: 1rem; cursor: pointer; outline: none; background: white; margin: 0 4px;">
                            ${state.part01SlidesData.map((_, i) => `<option value="${i+1}" ${state.part01CurrentSlide === i+1 ? 'selected' : ''}>${i+1}</option>`).join('')}
                        </select>&nbsp; / &nbsp;<span id="p1-slide-total">${state.part01TotalSlides}</span>
                    </div>
                    <button id="p1-slide-next" class="ppt-nav-btn" style="background: linear-gradient(135deg, var(--accent-strong), #2d6f62); border: none; color: white;">
                        TIẾP TỤC <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="m9 18 6-6 6 6"/></svg>
                    </button>
                </div>
            </div>
        `;
        
        updatePart01SlideView();
        
        document.getElementById("p1-slide-prev").addEventListener("click", () => {
            if (state.part01CurrentSlide > 1) {
                state.part01CurrentSlide--;
                updatePart01SlideView();
            }
        });
        
        document.getElementById("p1-slide-next").addEventListener("click", () => {
            if (state.part01CurrentSlide < state.part01TotalSlides) {
                state.part01CurrentSlide++;
                updatePart01SlideView();
            }
        });

        document.getElementById("p1-slide-select").addEventListener("change", (e) => {
            state.part01CurrentSlide = parseInt(e.target.value);
            updatePart01SlideView();
        });
    }
    
    function updatePart01SlideView() {
        const slide = state.part01SlidesData[state.part01CurrentSlide - 1];
        if (!slide) return;
        
        const contentContainer = document.getElementById("p1-slide-content");
        const selectEl = document.getElementById("p1-slide-select");
        if (selectEl) selectEl.value = state.part01CurrentSlide;
        
        const prevBtn = document.getElementById("p1-slide-prev");
        const nextBtn = document.getElementById("p1-slide-next");
        
        
        if (slide.practice) {
            const p = slide.practice;
            const imgPath = slide.images && slide.images.length > 0 ? `data/graphics/part01/${slide.images[0]}` : '';
            const labels = ['A', 'B', 'C', 'D'];
            
            // 4 Circular Buttons
            let circlesHtml = '';
            labels.forEach(label => {
                const isCorrect = label === p.answer;
                circlesHtml += `
                    <button type="button" class="practice-circle-opt" data-option="${label}" data-correct="${isCorrect}" onclick="selectPracticeOption(this)" title="Chọn phương án (${label})">
                        ${label}
                    </button>
                `;
            });
            
            // 4 Transcript Rows (hidden initially inside #practice-transcript-box)
            let transcriptRowsHtml = '';
            p.options.forEach((opt, i) => {
                const isCorrect = labels[i] === p.answer;
                transcriptRowsHtml += `
                    <div class="practice-transcript-row" data-option="${labels[i]}" data-correct="${isCorrect}">
                        <div class="row-left">
                            <span class="row-label">(${labels[i]})</span>
                            <span class="row-text">${opt}</span>
                        </div>
                        <span class="transcript-badge-tag"></span>
                    </div>
                `;
            });
            
            let vocabHtml = '';
            if (p.vocab && p.vocab.length > 0) {
                p.vocab.forEach(v => {
                    vocabHtml += `
                        <div style="display: flex; align-items: baseline; gap: 12px; margin-bottom: 10px; padding-bottom: 10px; border-bottom: 1px dashed #e2e8f0; font-size: 1.3rem;">
                            <span style="font-weight: 700; color: #0284c7; min-width: 170px; display: inline-flex; align-items: center; gap: 6px;">${v.en} <span onclick="playTTS(this.dataset.text, event)" data-text="${v.en.replace(/"/g, '&quot;')}" style="cursor: pointer; opacity: 0.6; font-size: 1rem;" onmouseover="this.style.opacity='1'" onmouseout="this.style.opacity='0.6'" title="Đọc từ này">🔊</span></span>
                            <span style="color: #334155; font-weight: 500;">- ${v.vi}</span>
                        </div>
                    `;
                });
            }

            const practiceStyles = `
                <style>
                    .practice-circle-opt {
                        width: 72px;
                        height: 72px;
                        border-radius: 50%;
                        background: #ffffff;
                        color: var(--accent-ink);
                        border: 3px solid #bfdbfe;
                        font-size: 1.7rem;
                        font-weight: 800;
                        cursor: pointer;
                        display: inline-flex;
                        align-items: center;
                        justify-content: center;
                        box-shadow: 0 4px 14px rgba(37,99,235,0.1);
                        transition: all 0.2s cubic-bezier(0.4, 0, 0.2, 1);
                        user-select: none;
                        outline: none;
                    }
                    #practice-options-container:not([data-checked="true"]) .practice-circle-opt:hover {
                        background: var(--accent-ink) !important;
                        color: #ffffff !important;
                        border-color: #1d4ed8 !important;
                        transform: translateY(-3px) scale(1.08);
                        box-shadow: 0 8px 22px rgba(37,99,235,0.3);
                    }
                    #practice-options-container:not([data-checked="true"]) .practice-circle-opt:active {
                        transform: scale(0.96);
                    }
                    .practice-transcript-row {
                        display: flex;
                        align-items: center;
                        justify-content: space-between;
                        gap: 16px;
                        padding: 16px 22px;
                        border-radius: 12px;
                        border: 1.5px solid #e2e8f0;
                        background: #ffffff;
                        transition: all 0.25s ease;
                    }
                    .practice-transcript-row .row-left {
                        display: flex;
                        align-items: center;
                        gap: 14px;
                        flex: 1;
                    }
                    .practice-transcript-row .row-label {
                        font-weight: 800;
                        font-size: 1.45rem;
                        min-width: 44px;
                        color: #475569;
                        flex-shrink: 0;
                    }
                    .practice-transcript-row .row-text {
                        font-size: 1.35rem;
                        color: #0f172a;
                        font-weight: 600;
                        line-height: 1.55;
                    }
                    .transcript-badge-tag {
                        display: none;
                        padding: 6px 14px;
                        border-radius: 20px;
                        font-size: 1rem;
                        font-weight: 800;
                        flex-shrink: 0;
                    }
                    @keyframes fadeInDown {
                        from { opacity: 0; transform: translateY(-8px); }
                        to { opacity: 1; transform: translateY(0); }
                    }
                </style>
            `;

            contentContainer.innerHTML = `
                ${practiceStyles}
                <div style="display: flex; flex-direction: column; align-items: center; width: 100%; max-width: 920px; margin: 0 auto;">
                    <!-- 1. FULL IMAGE ON TOP -->
                    <div style="width: 100%; display: flex; justify-content: center; align-items: center; background: #ffffff; border: 1.5px solid #e2e8f0; border-radius: 14px; padding: 14px; box-shadow: 0 4px 16px rgba(0,0,0,0.06); margin-bottom: 22px;">
                        <img src="${imgPath}" alt="Practice Image" style="max-height: 460px; max-width: 100%; width: auto; height: auto; object-fit: contain; border-radius: 8px; display: block;">
                    </div>

                    <!-- 2. 4 CLICKABLE CIRCLES BELOW IMAGE -->
                    <div style="display: flex; flex-direction: column; align-items: center; width: 100%; margin-bottom: 8px;">
                        <div style="font-size: 1.15rem; font-weight: 800; color: #475569; text-transform: uppercase; letter-spacing: 0.05em; margin-bottom: 14px; display: flex; align-items: center; gap: 8px;">
                            <span>🎧 Click chọn phương án A, B, C hoặc D:</span>
                        </div>
                        <div id="practice-options-container" style="display: flex; flex-direction: row; justify-content: center; align-items: center; gap: 26px; flex-wrap: wrap; margin-bottom: 8px;">
                            ${circlesHtml}
                        </div>
                    </div>

                    <!-- 3. TRANSCRIPT & VOCABULARY SECTION (REVEALED AFTER CLICK) -->
                    <div id="practice-transcript-box" style="display: none; flex-direction: column; gap: 12px; width: 100%; margin-top: 16px; animation: fadeInDown 0.3s ease;">
                        <div style="display: flex; align-items: center; justify-content: space-between; border-bottom: 2px solid #e2e8f0; padding-bottom: 12px; margin-bottom: 4px; flex-wrap: wrap; gap: 12px;">
                            <div id="practice-result-msg"></div>
                            <button type="button" onclick="resetPracticeQuestion()" style="background: #ffffff; border: 1.5px solid #cbd5e1; color: #334155; padding: 8px 18px; border-radius: 10px; font-weight: 700; font-size: 1.05rem; cursor: pointer; display: inline-flex; align-items: center; gap: 8px; box-shadow: 0 2px 6px rgba(0,0,0,0.04); transition: all 0.2s;" onmouseover="this.style.background='#f8fafc'; this.style.borderColor='#94a3b8'" onmouseout="this.style.background='#ffffff'; this.style.borderColor='#cbd5e1'">
                                🔄 Làm lại (Ẩn script)
                            </button>
                        </div>
                        <div id="practice-transcript-rows" style="display: flex; flex-direction: column; gap: 10px;">
                            ${transcriptRowsHtml}
                        </div>
                        ${vocabHtml ? `
                        <details style="cursor: pointer; background: #ffffff; border: 1.5px solid #e2e8f0; border-radius: 12px; padding: 16px 20px; margin-top: 10px; box-shadow: 0 2px 8px rgba(0,0,0,0.02);">
                          <summary style="font-weight: 800; color: #16a34a; outline: none; list-style-type: '👉 '; font-size: 1.25rem;">Hiển thị từ vựng trọng tâm</summary>
                          <div style="margin-top: 16px;">
                            ${vocabHtml}
                          </div>
                        </details>
                        ` : ''}
                        ${(state.part01ActiveSection === 'dang_01' && state.part01CurrentSlide === state.part01TotalSlides) ? `
                        <div id="practice-congrats-box" style="margin-top: 24px; width: 100%; padding: 22px 24px; background: linear-gradient(135deg, #eff6ff, #f0fdf4); border: 2px solid #86efac; border-radius: 16px; display: flex; align-items: center; justify-content: space-between; gap: 16px; flex-wrap: wrap; box-shadow: 0 6px 20px rgba(22, 163, 74, 0.12);">
                            <div style="display: flex; align-items: center; gap: 14px;">
                                <span style="font-size: 2.2rem;">🎉</span>
                                <div>
                                    <div style="font-size: 1.15rem; font-weight: 800; color: #166534;">Chúc mừng bạn đã hoàn thành 6 câu bài tập thực hành!</div>
                                    <div style="font-size: 0.95rem; color: #15803d; margin-top: 2px;">Củng cố kiến thức ngay với hệ thống <strong>164 cụm từ vựng cốt lõi</strong> (Flashcard & Trắc nghiệm phản xạ).</div>
                                </div>
                            </div>
                            <button type="button" onclick="window.switchPart01Tab('trabai')" style="background: linear-gradient(135deg, #16a34a, #15803d); color: white; border: none; padding: 12px 22px; border-radius: 10px; font-weight: 800; font-size: 0.98rem; cursor: pointer; display: inline-flex; align-items: center; gap: 8px; box-shadow: 0 4px 12px rgba(22, 163, 74, 0.3); transition: all 0.2s;" onmouseover="this.style.transform='scale(1.03)'" onmouseout="this.style.transform='scale(1)'">
                                <span>🎯 VÀO TRẢ BÀI TỪ VỰNG NGAY</span>
                                <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="m9 18 6-6 6 6"/></svg>
                            </button>
                        </div>
                        ` : ''}
                    </div>
                </div>
            `;
        } else {
            let hasImage = slide.images && slide.images.length > 0;

        let isMultipleImages = hasImage && slide.images.length > 1;
        let imgHtml = "";
        
        if (hasImage) {
            let imgFlexDir = isMultipleImages ? "row" : "column";
            let imgGap = isMultipleImages ? "20px" : "0px";
            imgHtml = `<div class="slide-images" style="display: flex; flex-direction: ${imgFlexDir}; gap: ${imgGap}; align-items: center; justify-content: center; background: #f8fafc; border-radius: 12px; padding: 20px; border: 1px solid var(--border); box-shadow: inset 0 2px 10px rgba(0,0,0,0.02);">`;
            slide.images.forEach(img => {
                let imgMargin = isMultipleImages ? "0" : "0 0 8px 0";
                imgHtml += `<img src="data/graphics/part01/${img}" alt="Slide Image" style="max-width: 100%; max-height: 300px; object-fit: contain; border-radius: 8px; box-shadow: 0 4px 16px rgba(0,0,0,0.08); margin: ${imgMargin}; flex: 1; min-width: 0;">`;
            });
            imgHtml += `</div>`;
        }

        let isTitleSlide = false;
        if (!hasImage && slide.text.length > 0 && slide.text.length <= 4) {
            const strippedText = slide.text.map(t => t.replace(/<[^>]+>/g, ''));
            const hasLongText = strippedText.some(t => t.length > 60);
            const hasBullets = strippedText.some(t => t.includes('•') || t.includes('Directions:'));
            
            if (!hasLongText && !hasBullets) {
                isTitleSlide = true;
            }
        }
        
        let textHtml = slide.text.map((t, idx) => {
            if (t.trim().startsWith("http") || t.trim().match(/^[a-zA-Z0-9_\-\.]+$/)) {
                return '';
            }
            if (t.includes('class="slide-images"') || t.includes('style=')) {
                // If it already has custom styling or is a complex HTML block, don't wrap it with margin
                return `<div>${t}</div>`;
            }
            if (isTitleSlide) {
                return `<div style="margin-bottom: 24px; text-align: center; font-size: ${idx === 0 ? '2.25rem' : '1.75rem'}; font-weight: 800; line-height: 1.5; text-transform: uppercase;">${t}</div>`;
            }
            return `<div style="margin-bottom: 16px;">${t}</div>`;
        }).join('');
        
        if (hasImage) {
            if (isMultipleImages) {
                // Images horizontally, text below vertically centered
                contentContainer.innerHTML = `
                    <div style="display: flex; flex-direction: column; gap: 24px; width: 100%; align-items: center;">
                        ${imgHtml}
                        <div class="slide-text" style="font-size: 1.15rem; line-height: 1.8; color: var(--text-main); display: flex; flex-direction: column; align-items: center; text-align: center;">
                            ${textHtml}
                        </div>
                    </div>
                `;
            } else {
                // Single image: left/right balanced layout
                const isSectionTitle = slide.slide_index === 1 && slide.text.length <= 2;
                const isExampleSentence = slide.text.length === 1 && !slide.text[0].includes('<div');
                const isVocabSlide = slide.text.length >= 2 && !slide.text.some(t => t.includes('<div')) && !isSectionTitle;

                const singleImgHtml = `
                    <div class="slide-images" style="display: flex; align-items: center; justify-content: center; background: #ffffff; border-radius: 14px; padding: 14px; border: 1.5px solid #e2e8f0; box-shadow: 0 8px 24px rgba(0,0,0,0.06); width: 100%; max-width: 440px;">
                        <img src="data/graphics/part01/${slide.images[0]}" alt="Slide Image" style="max-width: 100%; max-height: 380px; width: auto; height: auto; object-fit: contain; border-radius: 8px; display: block;">
                    </div>
                `;

                let rightCardContent = "";
                if (isExampleSentence) {
                    const sentence = slide.text[0];
                    const audioUrl = slide.audio ? (slide.audio.startsWith('media/') ? slide.audio : `media/${slide.audio}`) : '';
                    const soundAction = audioUrl ? `playAudioFile('${audioUrl}', event)` : `playTTS(this.dataset.text, event)`;
                    rightCardContent = `
                        <div style="width: 100%; max-width: 480px; background: #ffffff; border: 1.5px solid #e2e8f0; border-radius: 14px; padding: 36px 30px; box-shadow: 0 8px 24px rgba(0,0,0,0.06); display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 18px;">
                            <div style="display: flex; align-items: center; gap: 8px;">
                                <span style="font-size: 0.85rem; font-weight: 800; text-transform: uppercase; letter-spacing: 0.08em; color: var(--accent-ink); background: #eff6ff; padding: 5px 16px; border-radius: 20px; border: 1px solid #dbeafe;">Ví dụ minh hoạ</span>
                                <span onclick="${soundAction}" data-text="${sentence.replace(/"/g, '&quot;')}" style="cursor: pointer; font-size: 1.15rem; color: var(--accent-ink); display: inline-flex; align-items: center; justify-content: center; width: 32px; height: 32px; border-radius: 50%; background: #eff6ff; transition: all 0.2s;" onmouseover="this.style.background='#dbeafe'" onmouseout="this.style.background='#eff6ff'" title="Nghe audio chuẩn TOEIC">🔊</span>
                            </div>
                            <div style="font-size: 1.75rem; font-weight: 600; line-height: 1.6; color: #1e293b; text-align: center;">
                                ${sentence}
                            </div>
                        </div>
                    `;
                } else if (isVocabSlide) {
                    const audioUrl = slide.audio ? (slide.audio.startsWith('media/') ? slide.audio : `media/${slide.audio}`) : '';
                    const soundAction = audioUrl ? `playAudioFile('${audioUrl}', event)` : `playTTS(this.dataset.text, event)`;
                    rightCardContent = `
                        <div style="width: 100%; max-width: 480px; background: #ffffff; border: 1.5px solid #e2e8f0; border-radius: 14px; padding: 32px 28px; box-shadow: 0 8px 24px rgba(0,0,0,0.06); display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 12px;">
                            <div style="display: flex; align-items: center; gap: 8px;">
                                <span style="font-size: 0.85rem; font-weight: 800; text-transform: uppercase; letter-spacing: 0.08em; color: #0284c7; background: #e0f2fe; padding: 5px 16px; border-radius: 20px; border: 1px solid #bae6fd;">Từ vựng trọng tâm</span>
                                <span onclick="${soundAction}" data-text="${slide.text[0].replace(/"/g, '&quot;')}" style="cursor: pointer; font-size: 1.15rem; color: #0284c7; display: inline-flex; align-items: center; justify-content: center; width: 32px; height: 32px; border-radius: 50%; background: #e0f2fe; transition: all 0.2s;" onmouseover="this.style.background='#bae6fd'" onmouseout="this.style.background='#e0f2fe'" title="Nghe phát âm">🔊</span>
                            </div>
                            <div style="font-size: 2.3rem; font-weight: 800; line-height: 1.2; text-align: center; color: #0284c7;">${slide.text[0]}</div>
                            ${slide.text[1] ? `<div style="font-size: 1.35rem; color: #64748b; font-family: 'Segoe UI', system-ui, sans-serif; text-align: center;">${slide.text[1]}</div>` : ''}
                            ${slide.text[2] ? `<div style="font-size: 1.6rem; font-weight: 700; color: #16a34a; text-align: center;">${slide.text[2]}</div>` : ''}
                            ${slide.text.length > 3 ? `
                                <div style="margin-top: 8px; padding: 10px 14px; background: #f8fafc; border-radius: 8px; border: 1px dashed #cbd5e1; width: 100%; text-align: center;">
                                    ${slide.text.slice(3).map(extra => `<div style="font-size: 1.15rem; line-height: 1.5; color: #334155;">${extra}</div>`).join('')}
                                </div>
                            ` : ''}
                        </div>
                    `;
                } else if (isSectionTitle) {
                    rightCardContent = `
                        <div style="width: 100%; max-width: 480px; background: #ffffff; border: 1.5px solid #e2e8f0; border-radius: 14px; padding: 36px 28px; box-shadow: 0 8px 24px rgba(0,0,0,0.06); display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 16px;">
                            <span style="font-size: 0.85rem; font-weight: 800; text-transform: uppercase; letter-spacing: 0.08em; color: var(--accent-ink); background: #eff6ff; padding: 5px 16px; border-radius: 20px; border: 1px solid #dbeafe;">Chủ đề bài học</span>
                            ${slide.text.map((t, idx) => `<div style="font-size: ${idx === 0 ? '1.9rem' : '1.5rem'}; font-weight: 800; text-align: center; line-height: 1.4;">${t}</div>`).join('')}
                        </div>
                    `;
                } else {
                    rightCardContent = `
                        <div style="width: 100%; max-width: 480px; background: #ffffff; border: 1.5px solid #e2e8f0; border-radius: 14px; padding: 32px 28px; box-shadow: 0 8px 24px rgba(0,0,0,0.06); display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 14px;">
                            ${textHtml}
                        </div>
                    `;
                }

                contentContainer.innerHTML = `
                    <div style="display: flex; flex-direction: row; gap: 40px; align-items: center; justify-content: center; width: 100%; height: 100%; max-width: 960px; margin: 0 auto; flex-wrap: wrap;">
                        <div style="flex: 1; min-width: 320px; display: flex; justify-content: center; align-items: center; max-width: 460px;">
                            ${singleImgHtml}
                        </div>
                        <div class="slide-text" style="flex: 1; min-width: 320px; display: flex; flex-direction: column; justify-content: center; align-items: center; text-align: center; max-width: 480px;">
                            ${rightCardContent}
                        </div>
                    </div>
                `;
            }
        } else {
            let containerStyle = isTitleSlide 
                ? `display: flex; flex-direction: column; justify-content: center; align-items: center; width: 100%; height: 100%;`
                : `display: flex; flex-direction: column; justify-content: center; align-items: flex-start; width: 100%; height: 100%;`;
                
            contentContainer.innerHTML = `
                <div style="${containerStyle}">
                    ${textHtml}
                </div>
            `;
        }
        
                }

        prevBtn.style.opacity = state.part01CurrentSlide === 1 ? "0.4" : "1";
        prevBtn.style.cursor = state.part01CurrentSlide === 1 ? "not-allowed" : "pointer";
        nextBtn.style.opacity = state.part01CurrentSlide === state.part01TotalSlides ? "0.4" : "1";
        nextBtn.style.cursor = state.part01CurrentSlide === state.part01TotalSlides ? "not-allowed" : "pointer";
        
        const audioBar = document.getElementById("p1-slide-audio-bar");
        const audioContainer = document.getElementById("p1-slide-audio-container");
        audioContainer.innerHTML = '';
        if (slide.audio) {
            audioBar.style.display = "block";
            createAudioPlayer(slide.audio, audioContainer);
        } else {
            audioBar.style.display = "none";
        }
    }

    
    function renderTestP1(testData, container) {
        if (!testData.practice_sets || testData.practice_sets.length === 0) {
            container.innerHTML = "<p>Đề thi đang được cập nhật...</p>";
            return;
        }

        if (!window.toggleP1TestAudio) {
            window.toggleP1TestAudio = function(globalQId, audioSrc) {
                const audio = document.getElementById(`audio-${globalQId}`);
                const icon = document.getElementById(`icon-${globalQId}`);
                if (!audio) return;

                // Stop other playing test audios
                document.querySelectorAll("audio[id^='audio-p1_']").forEach(other => {
                    if (other !== audio && !other.paused) {
                        other.pause();
                        const otherId = other.id.replace("audio-", "");
                        const otherIcon = document.getElementById(`icon-${otherId}`);
                        if (otherIcon) otherIcon.innerHTML = '<path d="M8 5v14l11-7z"/>';
                    }
                });

                if (audio.paused) {
                    if (!audio.src || audio.src === window.location.href) {
                        audio.src = audioSrc;
                    }
                    const playPromise = audio.play();
                    if (playPromise !== undefined) {
                        playPromise.then(() => {
                            if (icon) icon.innerHTML = '<path d="M6 19h4V5H6v14zm8-14v14h4V5h-4z"/>';
                            window.initP1TestAudioMeta(globalQId);
                        }).catch(err => {
                            console.warn("Retrying audio play directly:", err);
                            audio.src = audioSrc;
                            audio.load();
                            audio.play().then(() => {
                                if (icon) icon.innerHTML = '<path d="M6 19h4V5H6v14zm8-14v14h4V5h-4z"/>';
                            }).catch(e => console.error("Play failed:", e));
                        });
                    }
                } else {
                    audio.pause();
                    if (icon) icon.innerHTML = '<path d="M8 5v14l11-7z"/>';
                }
            };

            window.initP1TestAudioMeta = function(globalQId) {
                const audio = document.getElementById(`audio-${globalQId}`);
                const dur = document.getElementById(`dur-${globalQId}`);
                const seek = document.getElementById(`seek-${globalQId}`);
                if (audio && dur && !isNaN(audio.duration) && audio.duration > 0) {
                    const m = Math.floor(audio.duration / 60).toString().padStart(2, "0");
                    const s = Math.floor(audio.duration % 60).toString().padStart(2, "0");
                    dur.textContent = `${m}:${s}`;
                    if (seek) seek.max = audio.duration;
                }
            };

            window.syncP1TestAudioTime = function(globalQId) {
                const audio = document.getElementById(`audio-${globalQId}`);
                const cur = document.getElementById(`cur-${globalQId}`);
                const dur = document.getElementById(`dur-${globalQId}`);
                const seek = document.getElementById(`seek-${globalQId}`);
                if (audio && cur) {
                    const m = Math.floor(audio.currentTime / 60).toString().padStart(2, "0");
                    const s = Math.floor(audio.currentTime % 60).toString().padStart(2, "0");
                    cur.textContent = `${m}:${s}`;
                    if (dur && (dur.textContent === "00:00" || dur.textContent === "--:--") && !isNaN(audio.duration) && audio.duration > 0) {
                        const dm = Math.floor(audio.duration / 60).toString().padStart(2, "0");
                        const ds = Math.floor(audio.duration % 60).toString().padStart(2, "0");
                        dur.textContent = `${dm}:${ds}`;
                        if (seek) seek.max = audio.duration;
                    }
                    if (seek && !seek.dataset.isSeeking) {
                        seek.value = audio.currentTime;
                    }
                }
            };

            window.seekP1TestAudio = function(globalQId, val) {
                const audio = document.getElementById(`audio-${globalQId}`);
                if (audio) audio.currentTime = parseFloat(val);
            };

            window.setSpeedP1TestAudio = function(globalQId, speed) {
                const audio = document.getElementById(`audio-${globalQId}`);
                if (audio) audio.playbackRate = parseFloat(speed);
            };

            window.onP1TestAudioEnded = function(globalQId) {
                const icon = document.getElementById(`icon-${globalQId}`);
                const seek = document.getElementById(`seek-${globalQId}`);
                const cur = document.getElementById(`cur-${globalQId}`);
                if (icon) icon.innerHTML = '<path d="M8 5v14l11-7z"/>';
                if (seek) seek.value = 0;
                if (cur) cur.textContent = "00:00";
            };
        }

        if (!window.checkP1TestAnswer) {
            window.checkP1TestAnswer = function(globalQId, selectedKey, correctKey) {
                const card = document.getElementById(`p1-test-card-${globalQId}`);
                if (!card) return;
                
                const isCorrect = (selectedKey === correctKey);
                if (isCorrect) {
                    if (window.SoundEffects) window.SoundEffects.playCorrect();
                } else {
                    if (window.SoundEffects) window.SoundEffects.playWrong();
                }

                const btns = card.querySelectorAll('.p1-interactive-btn');
                btns.forEach(btn => {
                    btn.style.pointerEvents = 'none';
                    if (btn.id === `btn-${globalQId}-${correctKey}`) {
                        btn.classList.add('correct');
                    } else if (btn.id === `btn-${globalQId}-${selectedKey}` && selectedKey !== correctKey) {
                        btn.classList.add('incorrect');
                    }
                });
                
                const transcript = card.querySelector('.p1-ex-transcript');
                if (transcript) {
                    transcript.style.display = 'block';
                    transcript.style.animation = 'fadeIn 0.5s ease forwards';
                }
                
                const correctChoice = document.getElementById(`transcript-choice-${globalQId}-${correctKey}`);
                if (correctChoice) correctChoice.classList.add('highlight-correct');
                
                // Save progress
                state.answeredQuestions[globalQId] = selectedKey;
                try {
                    localStorage.setItem("toeic_answered_questions", JSON.stringify(state.answeredQuestions));
                } catch(e) {}
                updateRouteProgress();
            };
        }

        let html = `
            <style>
                @keyframes fadeIn { from { opacity: 0; transform: translateY(10px); } to { opacity: 1; transform: translateY(0); } }
                .p1-ex-card {
                    background: var(--bg-card); border: 1px solid rgba(255,255,255,0.08); padding: 30px; border-radius: 24px;
                    margin-bottom: 30px; box-shadow: 0 4px 20px rgba(0,0,0,0.1); transition: all 0.4s ease;
                    backdrop-filter: blur(10px); display: flex; flex-direction: column; align-items: center;
                }
                .p1-ex-card:hover { border-color: rgba(99, 102, 241, 0.4); box-shadow: 0 15px 35px rgba(0,0,0,0.15); }
                
                .p1-image-container { width: 100%; max-width: 500px; margin-bottom: 25px; border-radius: 12px; overflow: hidden; box-shadow: 0 5px 15px rgba(0,0,0,0.2); }
                .p1-image-container img { width: 100%; height: auto; display: block; object-fit: cover; }
                
                .p1-audio-player { text-align: center; margin-bottom: 25px; width: 100%; }
                .p1-custom-audio-bar {
                    display: flex;
                    align-items: center;
                    gap: 14px;
                    background: linear-gradient(135deg, rgba(15, 23, 42, 0.95), rgba(30, 41, 59, 0.95));
                    border: 1.5px solid rgba(99, 102, 241, 0.35);
                    border-radius: 50px;
                    padding: 8px 18px;
                    width: 100%;
                    max-width: 440px;
                    box-shadow: 0 4px 18px rgba(0,0,0,0.18);
                    margin: 0 auto;
                }
                .p1-custom-play-btn {
                    width: 44px;
                    height: 44px;
                    border-radius: 50%;
                    background: linear-gradient(135deg, #6366f1, #4f46e5);
                    color: white;
                    border: none;
                    cursor: pointer;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    flex-shrink: 0;
                    box-shadow: 0 4px 12px rgba(99, 102, 241, 0.4);
                    transition: all 0.2s cubic-bezier(0.4, 0, 0.2, 1);
                    outline: none;
                }
                .p1-custom-play-btn:hover {
                    transform: scale(1.08);
                    box-shadow: 0 6px 18px rgba(99, 102, 241, 0.6);
                }
                .p1-custom-play-btn:active {
                    transform: scale(0.95);
                }
                
                .p1-interactive-buttons { display: flex; justify-content: center; gap: 20px; margin-bottom: 10px; flex-wrap: wrap; }
                .p1-interactive-btn {
                    background: rgba(255,255,255,0.03); border: 2px solid rgba(255,255,255,0.15); color: var(--text-main);
                    width: 65px; height: 65px; border-radius: 50%; font-size: 1.25rem; font-weight: 800;
                    cursor: pointer; transition: all 0.3s cubic-bezier(0.175, 0.885, 0.32, 1.275); 
                    display: flex; align-items: center; justify-content: center; outline: none;
                }
                .p1-interactive-btn:hover { background: rgba(99, 102, 241, 0.1); border-color: #6366f1; transform: scale(1.1); color: #818cf8; }
                .p1-interactive-btn.correct { background: #16a34a; border-color: #15803d; color: white; transform: scale(1.1); box-shadow: 0 0 15px rgba(22, 163, 74, 0.5); }
                .p1-interactive-btn.incorrect { background: #dc2626; border-color: #b91c1c; color: white; transform: scale(0.95); opacity: 0.8; }
                
                .p1-ex-transcript {
                    margin-top: 25px; padding-top: 25px; border-top: 1px dashed rgba(255,255,255,0.15); width: 100%;
                }
                .p1-ex-transcript-choices { display: flex; flex-direction: column; gap: 10px; }
                .p1-ex-transcript-choice {
                    display: flex; gap: 15px; font-size: 1.1rem; color: var(--text-muted); padding: 12px 18px;
                    border-radius: 12px; background: var(--border); transition: all 0.3s ease; border: 1px solid transparent;
                }
                .p1-ex-transcript-choice .lbl { font-weight: 900; color: #94a3b8; min-width: 25px; }
                .p1-ex-transcript-choice.highlight-correct {
                    background: rgba(34, 197, 94, 0.1); color: #4ade80; border-color: rgba(34, 197, 94, 0.3);
                }
                .p1-ex-transcript-choice.highlight-correct .lbl { color: #4ade80; }
            </style>
            
            <div class="p2-hero" style="background: radial-gradient(circle at 0% 0%, rgba(99, 102, 241, 0.15) 0%, transparent 50%), linear-gradient(145deg, #0f172a 0%, #020617 100%); margin-bottom: 30px; padding: 24px; border-radius: 16px; color: #f8fafc;">
                <h2 class="p2-hero-title" style="text-align: center; font-weight: 800; font-size: 1.5rem; margin-bottom: 8px; color: #f8fafc;">LUYỆN TẬP TƯƠNG TÁC: ${testData.title}</h2>
                <p class="p2-hero-subtitle" style="text-align: center; color: #94a3b8;">Bấm PLAY để nghe Audio. Chọn đáp án A, B, C, D để hiện nội dung chi tiết.</p>
            </div>
            <div class="practice-sets-container" style="display: flex; flex-direction: column; gap: 20px;">
        `;
        
        testData.practice_sets.forEach((set, setIndex) => {
            const q = set.questions[0]; 
            if (!q) return;
            
            const qId = q.id;
            const globalQId = `p1_${testData.id}_q_${qId}`;
            const correctAns = q.answer || 'A';
            const savedAns = state.answeredQuestions[globalQId] || null;
            
            // Image path: since set.image is already "part01/ets2025/...", we prepend "media/"
            const imageHtml = set.image ? `
                <div class="p1-image-container">
                    <img src="media/${set.image}" alt="Question ${qId}" onerror="this.src='data/graphics/part01/${set.image}'">
                </div>
            ` : '';
            
            const audioHtml = set.audio ? `
                <div class="p1-audio-player">
                    <div class="p1-custom-audio-bar">
                        <button type="button" class="p1-custom-play-btn" id="play-btn-${globalQId}" onclick="window.toggleP1TestAudio('${globalQId}', 'media/${set.audio}')" title="Phát / Dừng Audio">
                            <svg id="icon-${globalQId}" viewBox="0 0 24 24" width="22" height="22" fill="currentColor">
                                <path d="M8 5v14l11-7z"/>
                            </svg>
                        </button>
                        <div style="flex: 1; display: flex; flex-direction: column; gap: 3px;">
                            <div style="display: flex; justify-content: space-between; font-size: 0.8rem; font-weight: 700; color: #94a3b8; font-family: monospace;">
                                <span id="cur-${globalQId}">00:00</span>
                                <span id="dur-${globalQId}">00:21</span>
                            </div>
                            <input type="range" id="seek-${globalQId}" min="0" max="100" value="0" step="0.1" 
                                   style="width: 100%; height: 5px; border-radius: 3px; accent-color: #6366f1; cursor: pointer; outline: none;"
                                   onmousedown="this.dataset.isSeeking='true'"
                                   onmouseup="delete this.dataset.isSeeking"
                                   ontouchstart="this.dataset.isSeeking='true'"
                                   ontouchend="delete this.dataset.isSeeking"
                                   oninput="window.seekP1TestAudio('${globalQId}', this.value)">
                        </div>
                        <select id="speed-${globalQId}" onchange="window.setSpeedP1TestAudio('${globalQId}', this.value)" style="background: rgba(15, 23, 42, 0.9); color: #cbd5e1; border: 1px solid rgba(255,255,255,0.15); border-radius: 8px; padding: 4px 6px; font-size: 0.8rem; font-weight: 700; outline: none; cursor: pointer;">
                            <option value="0.75">0.75x</option>
                            <option value="1.0" selected>1.0x</option>
                            <option value="1.2">1.2x</option>
                        </select>
                    </div>
                    <audio id="audio-${globalQId}" src="media/${set.audio}" preload="auto" playsinline style="display: none;"
                           onloadedmetadata="window.initP1TestAudioMeta('${globalQId}')"
                           ontimeupdate="window.syncP1TestAudioTime('${globalQId}')"
                           onended="window.onP1TestAudioEnded('${globalQId}')">
                        <source src="media/${set.audio}" type="audio/mpeg">
                        <source src="./media/${set.audio}" type="audio/mpeg">
                    </audio>
                </div>
            ` : `<div class="p1-audio-player"><p style="color:#ef4444;">[Thiếu Audio]</p></div>`;
            
            let interactiveButtons = '<div class="p1-interactive-buttons">';
            let transcriptChoicesHtml = '<div class="p1-ex-transcript-choices">';
            
            if (q.choices) {
                ['A', 'B', 'C', 'D'].forEach(key => {
                    const choiceText = q.choices[key] || "";
                    let btnClass = "p1-interactive-btn";
                    
                    if (savedAns) {
                        btnClass += " disabled";
                        if (key === correctAns) btnClass += " correct";
                        else if (key === savedAns) btnClass += " incorrect";
                    }
                    
                    const pointerEvents = savedAns ? "pointer-events: none;" : "";
                    
                    interactiveButtons += `
                        <button class="${btnClass}" id="btn-${globalQId}-${key}" style="${pointerEvents}"
                                onclick="window.checkP1TestAnswer('${globalQId}', '${key}', '${correctAns}')">
                            ${key}
                        </button>
                    `;
                    
                    let highlightClass = (savedAns && key === correctAns) ? "highlight-correct" : "";
                    const vietText = (q.vietnamese_choices && q.vietnamese_choices[key]) ? q.vietnamese_choices[key] : "";
                    const vietHtml = vietText ? `<br><span style="font-style: italic; color: var(--color-purple); font-size: 0.95rem;">${vietText}</span>` : "";
                    
                    const clickableChoice = (set.audio && window.clickableTranscript && choiceText)
                        ? window.clickableTranscript.wrapLineHtml(choiceText, "", set.audio, ['A','B','C','D'].indexOf(key), "part01")
                        : choiceText;
                    transcriptChoicesHtml += `
                        <div class="p1-ex-transcript-choice ${highlightClass}" id="transcript-choice-${globalQId}-${key}">
                            <span class="lbl">(${key})</span> <span class="txt">${clickableChoice}${vietHtml}</span>
                        </div>
                    `;
                });
            }
            interactiveButtons += '</div>';
            transcriptChoicesHtml += '</div>';

            let vocabHtml = '';
            if (q.vocabulary && q.vocabulary.length > 0) {
                let vocabItems = q.vocabulary.map(v => `
                    <div style="margin-bottom: 8px; font-size: 1.05rem;">
                        <span style="font-weight: 700; color: #0284c7;">${v.pos === 'v' && v.base && v.gerund && v.base !== v.gerund ? `${v.base} ➔ ${v.gerund}` : v.en}</span> 
                        <span style="color: #64748b; font-size: 0.9em; font-family: monospace;">${v.ipa}</span>
                        <span style="color: #a855f7; font-size: 0.9em; font-style: italic;">(${v.pos})</span>: 
                        <span style="color: var(--text-main);">${v.vi}</span>
                        <span onclick="playTTS(this.dataset.text, event)" data-text="${(v.pos === 'v' && v.base && v.gerund && v.base !== v.gerund ? v.base + ', ' + v.gerund : (v.base || v.en)).replace(/"/g, '&quot;')}" style="cursor: pointer; margin-left: 6px; opacity: 0.6; font-size: 1.1em;" onmouseover="this.style.opacity='1'" onmouseout="this.style.opacity='0.6'" title="Đọc từ này">🔊</span>
                    </div>
                `).join('');
                vocabHtml = `
                    <div class="p1-vocab-box" style="margin-top: 20px; padding: 18px 20px; border-radius: 12px; background: var(--bg-sidebar); border: 1px solid var(--border); box-shadow: inset 0 2px 4px rgba(0,0,0,0.05);">
                        <h4 style="font-weight: 800; font-size: 1.1rem; color: #10b981; margin-bottom: 15px; display: flex; align-items: center; gap: 8px; text-transform: uppercase;">
                            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H20v20H6.5a2.5 2.5 0 0 1 0-5H20"/></svg>
                            Từ vựng hữu ích
                        </h4>
                        ${vocabItems}
                    </div>
                `;
            }
            
            html += `
                <div class="p1-ex-card" id="p1-test-card-${globalQId}">
                    <h3 style="align-self: flex-start; margin-bottom: 20px; font-weight: 800; color: var(--text-main);">QUESTION ${qId}</h3>
                    ${imageHtml}
                    ${audioHtml}
                    ${interactiveButtons}
                    
                    <div class="p1-ex-transcript" id="transcript-${globalQId}" style="display: ${savedAns ? 'block' : 'none'};">
                        ${transcriptChoicesHtml}
                        ${vocabHtml}
                    </div>
                </div>
            `;
        });
        
        html += `</div>`;
        container.innerHTML = html;
    }

// ================= PART 01: TRẢ BÀI TỪ VỰNG =================

    function saveTraBaiLearned() {
        try {
            const secId = state.part01ActiveSection || 'dang_01';
            if (window.traBaiState && window.traBaiState.learnedIds) {
                const ids = JSON.stringify(Array.from(window.traBaiState.learnedIds));
                localStorage.setItem("p1_trabai_learned_ids_" + secId, ids);
                if (secId === 'dang_01') {
                    localStorage.setItem("p1_trabai_learned_ids", ids);
                }
            }
        } catch (e) {}
    }

    function getTraBaiFilteredItems() {
        const secId = state.part01ActiveSection || 'dang_01';
        if (typeof window.getPart01TraBaiData === 'function') {
            return window.getPart01TraBaiData(secId);
        }
        if (secId === 'dang_02') return window.part01Dang02TraBaiData || [];
        if (secId === 'dang_03') return window.part01Dang03TraBaiData || [];
        return window.part01Dang01TraBaiData || [];
    }

    function generatePart1BatchChips(itemsCount, currentBatch, selectFnName) {
        if (itemsCount <= 25) {
            return `
                <button type="button" class="tb-scope-chip active" onclick="${selectFnName}('all', this)">
                    🌟 Tất cả (${itemsCount} từ)
                </button>
            `;
        }
        const step = itemsCount > 100 ? 25 : (itemsCount > 50 ? 25 : 20);
        let html = `
            <button type="button" class="tb-scope-chip ${(currentBatch || 'all') === 'all' ? 'active' : ''}" onclick="${selectFnName}('all', this)">
                🌟 Tất cả (${itemsCount} từ)
            </button>
        `;
        let bIdx = 1;
        for (let start = 0; start < itemsCount; start += step) {
            const end = Math.min(start + step, itemsCount);
            const bKey = 'b' + bIdx;
            html += `
                <button type="button" class="tb-scope-chip ${currentBatch === bKey ? 'active' : ''}" onclick="${selectFnName}('${bKey}', this)">
                    Đợt ${bIdx} (${start + 1} - ${end})
                </button>
            `;
            bIdx++;
        }
        return html;
    }

    function slicePart1Batch(items, batch) {
        if (!batch || batch === 'all') return items;
        const total = items.length;
        const step = total > 100 ? 25 : (total > 50 ? 25 : 20);
        const m = String(batch).match(/^b(\d+)$/);
        if (m) {
            const bNum = parseInt(m[1], 10);
            const start = (bNum - 1) * step;
            const end = Math.min(start + step, total);
            return items.slice(start, end);
        }
        return items;
    }

    function shuffleTraBaiArray(arr) {
        const a = [...arr];
        for (let i = a.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [a[i], a[j]] = [a[j], a[i]];
        }
        return a;
    }

    function normalizeDictationText(str) {
        return (str || '')
            .toLowerCase()
            .replace(/['’]/g, "'")
            .replace(/[^a-z0-9'\s]/g, ' ')
            .replace(/\s+/g, ' ')
            .trim();
    }

    function renderTraBaiP1(container, sectionId = null) {
        const activeSec = sectionId || state.part01ActiveSection || 'dang_01';
        state.part01ActiveSection = activeSec;
        const allData = getTraBaiFilteredItems();
        if (!allData || allData.length === 0) {
            container.innerHTML = `<div style="text-align: center; padding: 50px; color: #64748b; font-size: 1.1rem;">Đang tải dữ liệu trả bài từ vựng...</div>`;
            return;
        }

        // Initialize state if not present or switched section
        if (!window.traBaiState || window.traBaiState.currentSection !== activeSec) {
            let savedLearned = [];
            try {
                const stored = localStorage.getItem("p1_trabai_learned_ids_" + activeSec) || (activeSec === 'dang_01' ? localStorage.getItem("p1_trabai_learned_ids") : null);
                savedLearned = JSON.parse(stored || "[]");
            } catch (e) { savedLearned = []; }

            window.traBaiState = {
                currentSection: activeSec,
                mode: 'flashcard',
                cardIndex: 0,
                isFlipped: false,
                learnedIds: new Set(savedLearned),
                // Quiz state
                quizBatch: 'all',
                quizQuestions: [],
                quizIndex: 0,
                quizAnswered: false,
                quizScore: 0,
                quizFinished: false,
                quizReview: [],
                // True/False state
                tfBatch: 'all',
                tfQuestions: [],
                tfIndex: 0,
                tfScore: 0,
                tfAnswered: false,
                tfFinished: false,
                tfReview: [],
                // Dictation state
                dictBatch: 'all',
                dictQuestions: [],
                dictIndex: 0,
                dictScore: 0,
                dictAnswered: false,
                dictFinished: false,
                dictReview: [],
                dictAutoPlay: true,
                // List state
                searchQuery: '',
                categoryFilter: 'all'
            };
        }

        // Attach global keydown listener once
        if (!window.tbKeyHandlerAttached) {
            window.tbKeyHandlerAttached = true;
            document.addEventListener("keydown", (e) => {
                if (!['dang_01', 'dang_02', 'dang_03'].includes(state.part01ActiveSection) || state.part01ActiveTab !== "trabai") return;
                if (!window.traBaiState) return;
                const mode = window.traBaiState.mode;

                // Flashcard shortcuts (when not typing)
                if (mode === "flashcard" && !["INPUT", "TEXTAREA", "SELECT"].includes(document.activeElement.tagName)) {
                    if (e.code === "Space") {
                        e.preventDefault();
                        window.tbFlipCard();
                    } else if (e.key === "ArrowLeft") {
                        e.preventDefault();
                        window.tbPrevCard();
                    } else if (e.key === "ArrowRight") {
                        e.preventDefault();
                        window.tbNextCard();
                    } else if (e.key === "1") {
                        window.tbMarkCard(false);
                    } else if (e.key === "2") {
                        window.tbMarkCard(true);
                    }
                }

                // Quiz shortcuts
                if (mode === "quiz" && !["INPUT", "TEXTAREA", "SELECT"].includes(document.activeElement.tagName)) {
                    const tbs = window.traBaiState;
                    if (tbs.quizAnswered) {
                        if (e.key === "Enter" || e.code === "Space") {
                            e.preventDefault();
                            window.tbNextQuizQuestion();
                        }
                    } else if (tbs.quizQuestions && tbs.quizQuestions.length > 0) {
                        const key = e.key.toUpperCase();
                        let choiceIdx = -1;
                        if (['1', 'A'].includes(key)) choiceIdx = 0;
                        else if (['2', 'B'].includes(key)) choiceIdx = 1;
                        else if (['3', 'C'].includes(key)) choiceIdx = 2;
                        else if (['4', 'D'].includes(key)) choiceIdx = 3;

                        if (choiceIdx !== -1) {
                            const container = document.getElementById("tb-quiz-options-box");
                            if (container) {
                                const btns = container.querySelectorAll(".tb-quiz-opt");
                                if (btns[choiceIdx]) btns[choiceIdx].click();
                            }
                        }
                    }
                }

                // True/False (Nghe chọn Đúng / Sai) shortcuts
                if (mode === "truefalse" && !["INPUT", "TEXTAREA", "SELECT"].includes(document.activeElement.tagName)) {
                    const tbs = window.traBaiState;
                    if (tbs.tfAnswered) {
                        if (e.key === "Enter" || e.code === "Space") {
                            e.preventDefault();
                            window.tbNextTFQuestion();
                        }
                    } else if (tbs.tfQuestions && tbs.tfQuestions.length > 0) {
                        if (e.key === "1" || e.key === "ArrowLeft" || e.key.toLowerCase() === "t") {
                            e.preventDefault();
                            window.tbAnswerTF(true);
                        } else if (e.key === "2" || e.key === "ArrowRight" || e.key.toLowerCase() === "f") {
                            e.preventDefault();
                            window.tbAnswerTF(false);
                        } else if (e.code === "Space") {
                            e.preventDefault();
                            window.tbReplayTFCurrentAudio(e);
                        }
                    }
                }

                // Dictation shortcuts
                if (mode === "dictation") {
                    const tbs = window.traBaiState;
                    // Ctrl+Space or Alt+Space replays audio
                    if ((e.ctrlKey || e.altKey) && e.code === "Space") {
                        e.preventDefault();
                        if (tbs.dictQuestions && tbs.dictQuestions[tbs.dictIndex]) {
                            playTTS(tbs.dictQuestions[tbs.dictIndex].en);
                        }
                    }
                }
            });
        }

        window.tbUpdateHeaderProgress = function() {
            const tbs = window.traBaiState;
            if (!tbs) return;
            const totalCount = (getTraBaiFilteredItems() || []).length;
            const learnedCount = tbs.learnedIds ? tbs.learnedIds.size : 0;
            const percent = totalCount > 0 ? Math.min(100, Math.round((learnedCount / totalCount) * 100)) : 0;

            const learnedCountEl = document.getElementById("tb-learned-count");
            const progressFillEl = document.getElementById("tb-progress-fill");
            if (learnedCountEl) learnedCountEl.textContent = learnedCount;
            if (progressFillEl) progressFillEl.style.width = `${percent}%`;
        };

        const tbs = window.traBaiState;
        const totalItemsCount = allData.length;
        const learnedCount = tbs.learnedIds.size;
        const percentLearned = Math.min(100, Math.round((learnedCount / totalItemsCount) * 100));

        let headerTitle = "TRẢ BÀI TỪ VỰNG: TRANH MÔ TẢ MỘT NGƯỜI";
        let headerDesc = `Đầy đủ <strong>${totalItemsCount} cụm từ vựng cốt lõi</strong> (bài giảng + bài tập thực hành ETS).`;
        if (activeSec === "dang_02") {
            headerTitle = "TRẢ BÀI TỪ VỰNG: TRANH CÓ NHIỀU NGƯỜI";
            headerDesc = `Đầy đủ <strong>${totalItemsCount} cụm từ vựng trọng tâm</strong> (chủ từ, động từ hành động + bài tập thực hành ETS).`;
        } else if (activeSec === "dang_03") {
            headerTitle = "TRẢ BÀI TỪ VỰNG: TRANH MÔ TẢ VẬT";
            headerDesc = `Đầy đủ <strong>${totalItemsCount} cụm từ vựng trọng tâm</strong> (giới từ, vị trí, cấu trúc mô tả vật + bài tập thực hành ETS).`;
        }

        container.innerHTML = `
            <div class="tb-main-container">
                <!-- TOP HEADER CARD: STATS & CLEAN NAVIGATION -->
                <div class="tb-header-card">
                    <div style="display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 16px;">
                        <div>
                            <div style="display: flex; align-items: center; gap: 8px;">
                                <span style="font-size: 1.5rem;">🎯</span>
                                <h2 style="font-size: 1.45rem; font-weight: 800; color: var(--text-main); margin: 0;">
                                    ${headerTitle}
                                </h2>
                            </div>
                            <p style="color: #64748b; font-size: 0.95rem; margin-top: 6px; margin-bottom: 0;">
                                ${headerDesc}
                            </p>
                        </div>
                        <!-- Progress stat pill -->
                        <div style="background: #f0fdf4; border: 1.5px solid #86efac; border-radius: 12px; padding: 10px 18px; text-align: right; min-width: 170px;">
                            <div style="font-size: 0.8rem; font-weight: 700; color: #166534; text-transform: uppercase; letter-spacing: 0.05em;">TIẾN ĐỘ THUỘC TỪ</div>
                            <div style="font-size: 1.4rem; font-weight: 800; color: #15803d; line-height: 1.2;">
                                <span id="tb-learned-count">${learnedCount}</span> / ${totalItemsCount} <span style="font-size: 0.95rem; font-weight: 700;">(${percentLearned}%)</span>
                            </div>
                            <div style="width: 100%; background: #dcfce7; height: 6px; border-radius: 4px; margin-top: 6px; overflow: hidden;">
                                <div id="tb-progress-fill" style="width: ${percentLearned}%; height: 100%; background: linear-gradient(90deg, #22c55e, #16a34a); transition: width 0.3s ease;"></div>
                            </div>
                        </div>
                    </div>

                    <!-- Mode Switcher Nav (5 modes: Flashcard, Quiz, Nghe Đúng / Sai, Dictation Gõ chữ, Tra cứu) -->
                    <div class="tb-modes-nav" style="max-width: 860px;">
                        <button type="button" class="tb-mode-btn ${tbs.mode === 'flashcard' ? 'active' : ''}" onclick="window.tbSetMode('flashcard')">
                            <span>🗂️</span> Lật thẻ Flashcard
                        </button>
                        <button type="button" class="tb-mode-btn ${tbs.mode === 'quiz' ? 'active' : ''}" onclick="window.tbSetMode('quiz')">
                            <span>⚡</span> Trắc nghiệm (${totalItemsCount} câu)
                        </button>
                        <button type="button" class="tb-mode-btn ${tbs.mode === 'truefalse' ? 'active' : ''}" onclick="window.tbSetMode('truefalse')">
                            <span>🎧</span> Nghe Đúng / Sai
                        </button>
                        <button type="button" class="tb-mode-btn ${tbs.mode === 'dictation' ? 'active' : ''}" onclick="window.tbSetMode('dictation')">
                            <span>✍️</span> Nghe & Gõ chữ
                        </button>
                        <button type="button" class="tb-mode-btn ${tbs.mode === 'list' ? 'active' : ''}" onclick="window.tbSetMode('list')">
                            <span>📋</span> Tra cứu toàn bộ
                        </button>
                    </div>
                </div>

                <!-- MAIN WORKSPACE ACCORDING TO ACTIVE MODE -->
                <div id="tb-active-workspace"></div>
            </div>
        `;

        window.tbRenderActiveMode();
    }

    window.tbRenderActiveMode = function() {
        const workspace = document.getElementById("tb-active-workspace");
        if (!workspace) return;
        const mode = window.traBaiState.mode;

        if (mode === "flashcard") {
            window.tbRenderFlashcardView(workspace);
        } else if (mode === "quiz") {
            window.tbRenderQuizView(workspace);
        } else if (mode === "truefalse") {
            window.tbRenderTrueFalseView(workspace);
        } else if (mode === "dictation") {
            window.tbRenderDictationView(workspace);
        } else if (mode === "list") {
            window.tbRenderListView(workspace);
        }
    };

    window.tbSetMode = function(mode) {
        window.traBaiState.mode = mode;
        window.traBaiState.isFlipped = false;
        document.querySelectorAll(".tb-mode-btn").forEach(btn => {
            btn.classList.remove("active");
        });
        if (event && event.currentTarget) event.currentTarget.classList.add("active");
        window.tbRenderActiveMode();
    };

    // ================= FLASHCARD MODE =================
    window.tbRenderFlashcardView = function(workspace) {
        const items = getTraBaiFilteredItems();
        if (items.length === 0) {
            workspace.innerHTML = `
                <div style="background: #ffffff; border: 1.5px solid #e2e8f0; border-radius: 16px; padding: 40px; text-align: center;">
                    <p style="color: #64748b;">Chưa có dữ liệu từ vựng.</p>
                </div>
            `;
            return;
        }

        const tbs = window.traBaiState;
        if (tbs.cardIndex >= items.length) tbs.cardIndex = 0;
        if (tbs.cardIndex < 0) tbs.cardIndex = items.length - 1;

        workspace.innerHTML = `
            <div style="display: flex; flex-direction: column; align-items: center; width: 100%;">
                <!-- 3D FLIP CARD CONTAINER -->
                <div id="tb-card-wrapper" class="tb-card-wrapper" onclick="window.tbFlipCard()">
                    <div id="tb-active-card-inner" class="tb-card-inner ${tbs.isFlipped ? 'flipped' : ''}">
                        <!-- FRONT OF CARD -->
                        <div class="tb-card-front" id="tb-card-front-content"></div>
                        <!-- BACK OF CARD -->
                        <div class="tb-card-back" id="tb-card-back-content"></div>
                    </div>
                </div>

                <!-- ACTION BUTTONS: MARK LEARNED & NAVIGATION -->
                <div style="width: 100%; max-width: 660px; margin-top: 20px; display: flex; flex-direction: column; gap: 14px;">
                    <!-- Row 1: Learned Status Buttons -->
                    <div style="display: flex; justify-content: center; gap: 16px;">
                        <button type="button" class="tb-ctrl-btn tb-btn-unlearned" onclick="window.tbMarkCard(false)" title="Chưa nhớ (Phím 1)">
                            <span>❌ Chưa nhớ (Phím 1)</span>
                        </button>
                        <button type="button" class="tb-ctrl-btn tb-btn-learned" onclick="window.tbMarkCard(true)" title="Đã thuộc (Phím 2)">
                            <span>✔️ Đã thuộc (Phím 2)</span>
                        </button>
                    </div>

                    <!-- Row 2: Nav Controls -->
                    <div class="tb-controls-bar">
                        <button type="button" class="tb-ctrl-btn" onclick="window.tbPrevCard()" title="Câu trước (Phím ←)">
                            <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="m15 18-6-6 6-6"/></svg>
                            Trước
                        </button>
                        
                        <div style="font-weight: 800; color: #475569; font-size: 1.05rem; padding: 6px 14px; background: #f8fafc; border-radius: 8px; border: 1px solid #e2e8f0;">
                            Thẻ <span id="tb-card-curr-num">${tbs.cardIndex + 1}</span> / <span id="tb-card-total-num">${items.length}</span>
                        </div>

                        <button type="button" class="tb-ctrl-btn" onclick="window.tbNextCard()" title="Câu tiếp (Phím →)">
                            Tiếp
                            <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="m9 18 6-6 6 6"/></svg>
                        </button>

                        <button type="button" class="tb-ctrl-btn" onclick="window.tbShuffleCards()" title="Xáo trộn thứ tự các thẻ">
                            <span>🔀 Xáo trộn</span>
                        </button>
                    </div>

                    <!-- Keyboard navigation guide -->
                    <div style="text-align: center; color: #94a3b8; font-size: 0.85rem; margin-top: 4px;">
                        💡 <strong>Phím tắt:</strong> [← / →]: Chuyển thẻ &nbsp;•&nbsp; [Phím Cách / Click]: Lật thẻ &nbsp;•&nbsp; [Phím 1]: Chưa nhớ &nbsp;•&nbsp; [Phím 2]: Đã thuộc
                    </div>
                </div>
            </div>
        `;

        window.tbUpdateCardContentOnly();
    };

    window.tbUpdateCardContentOnly = function() {
        const items = getTraBaiFilteredItems();
        const tbs = window.traBaiState;
        if (!items || items.length === 0) return;
        if (tbs.cardIndex >= items.length) tbs.cardIndex = 0;
        const item = items[tbs.cardIndex];

        const frontEl = document.getElementById("tb-card-front-content");
        const backEl = document.getElementById("tb-card-back-content");
        const currNumEl = document.getElementById("tb-card-curr-num");
        const totalNumEl = document.getElementById("tb-card-total-num");
        if (currNumEl) currNumEl.textContent = tbs.cardIndex + 1;
        if (totalNumEl) totalNumEl.textContent = items.length;

        const isLearned = tbs.learnedIds.has(item.id);
        const sourceBadgeColor = item.source === 'Bài giảng' ? 'var(--accent-ink)' : '#059669';
        const sourceBadgeBg = item.source === 'Bài giảng' ? '#eff6ff' : '#f0fdf4';
        const sourceBadgeBorder = item.source === 'Bài giảng' ? '#bfdbfe' : '#a7f3d0';

        if (frontEl) {
            frontEl.innerHTML = `
                <!-- Top Header on Front -->
                <div style="width: 100%; display: flex; justify-content: space-between; align-items: center;">
                    <div style="display: flex; align-items: center; gap: 8px;">
                        <span style="background: ${sourceBadgeBg}; color: ${sourceBadgeColor}; border: 1px solid ${sourceBadgeBorder}; padding: 4px 12px; border-radius: 20px; font-size: 0.82rem; font-weight: 800;">
                            ${item.source === 'Bài giảng' ? '📖 Bài giảng' : '📝 Bài tập ETS'} (Slide ${item.slide})
                        </span>
                        <span style="background: #f1f5f9; color: #475569; border: 1px solid #cbd5e1; padding: 4px 10px; border-radius: 20px; font-size: 0.8rem; font-weight: 700;">
                            ${item.category}
                        </span>
                    </div>
                    ${isLearned ? `
                        <span style="background: #dcfce7; color: #15803d; border: 1px solid #86efac; padding: 4px 10px; border-radius: 20px; font-size: 0.8rem; font-weight: 800; display: inline-flex; align-items: center; gap: 4px;">
                            ✔️ Đã thuộc
                        </span>
                    ` : ''}
                </div>

                <!-- Center Content on Front -->
                <div style="display: flex; flex-direction: column; align-items: center; gap: 14px; margin: auto 0;">
                    <div style="font-size: ${item.en.length > 25 ? '1.8rem' : '2.3rem'}; font-weight: 800; color: #0284c7; line-height: 1.35; max-width: 540px;">
                        ${item.en}
                    </div>
                    <button type="button" onclick="event.stopPropagation(); playTTS('${item.en.replace(/'/g, "\\'")}', event)" style="background: #f0f9ff; border: 1.5px solid #bae6fd; color: #0284c7; padding: 8px 18px; border-radius: 24px; font-size: 0.95rem; font-weight: 700; cursor: pointer; display: inline-flex; align-items: center; gap: 6px; box-shadow: 0 2px 6px rgba(2,132,199,0.1); transition: all 0.2s;" onmouseover="this.style.background='#e0f2fe'" onmouseout="this.style.background='#f0f9ff'">
                        <span>🔊</span> Nghe phát âm
                    </button>
                </div>

                <!-- Bottom Hint on Front -->
                <div style="font-size: 0.88rem; color: #94a3b8; display: flex; align-items: center; gap: 6px;">
                    <span>💡 Click vào thẻ hoặc bấm phím Cách để lật xem nghĩa tiếng Việt</span>
                </div>
            `;
        }

        if (backEl) {
            backEl.innerHTML = `
                <!-- Top Header on Back -->
                <div style="width: 100%; display: flex; justify-content: space-between; align-items: center;">
                    <span style="font-size: 0.85rem; font-weight: 800; text-transform: uppercase; letter-spacing: 0.06em; color: #166534;">
                        🇻🇳 NGHĨA TIẾNG VIỆT
                    </span>
                    <span style="font-size: 0.82rem; font-weight: 700; color: #15803d; background: #dcfce7; padding: 4px 12px; border-radius: 20px;">
                        ${item.category}
                    </span>
                </div>

                <!-- Center Content on Back -->
                <div style="display: flex; flex-direction: column; align-items: center; gap: 14px; margin: auto 0;">
                    <div style="font-size: ${item.vi.length > 30 ? '1.8rem' : '2.2rem'}; font-weight: 800; color: #15803d; line-height: 1.35; max-width: 540px;">
                        ${item.vi}
                    </div>
                    <div style="display: flex; align-items: center; gap: 8px; font-size: 1.25rem; font-weight: 600; color: #0369a1;">
                        <span>${item.en}</span>
                        <span onclick="event.stopPropagation(); playTTS('${item.en.replace(/'/g, "\\'")}', event)" style="cursor: pointer; opacity: 0.8;" title="Nghe lại">🔊</span>
                    </div>
                </div>

                <!-- Bottom Hint on Back -->
                <div style="font-size: 0.88rem; color: #166534; display: flex; align-items: center; gap: 6px;">
                    <span>💡 Click vào thẻ để lật lại mặt tiếng Anh</span>
                </div>
            `;
        }
    };

    window.tbFlipCard = function() {
        const tbs = window.traBaiState;
        tbs.isFlipped = !tbs.isFlipped;
        const inner = document.getElementById("tb-active-card-inner");
        if (inner) {
            if (tbs.isFlipped) inner.classList.add("flipped");
            else inner.classList.remove("flipped");
        }
    };

    window.tbPrevCard = function() {
        const items = getTraBaiFilteredItems();
        if (items.length === 0) return;
        const tbs = window.traBaiState;
        tbs.isFlipped = false;
        const inner = document.getElementById("tb-active-card-inner");
        if (inner) inner.classList.remove("flipped");
        tbs.cardIndex = (tbs.cardIndex - 1 + items.length) % items.length;
        window.tbUpdateCardContentOnly();
    };

    window.tbNextCard = function() {
        const items = getTraBaiFilteredItems();
        if (items.length === 0) return;
        const tbs = window.traBaiState;
        tbs.isFlipped = false;
        const inner = document.getElementById("tb-active-card-inner");
        if (inner) inner.classList.remove("flipped");
        tbs.cardIndex = (tbs.cardIndex + 1) % items.length;
        window.tbUpdateCardContentOnly();
    };

    window.tbShuffleCards = function() {
        const items = getTraBaiFilteredItems();
        if (items.length === 0) return;
        const tbs = window.traBaiState;
        tbs.cardIndex = Math.floor(Math.random() * items.length);
        tbs.isFlipped = false;
        const inner = document.getElementById("tb-active-card-inner");
        if (inner) inner.classList.remove("flipped");
        window.tbUpdateCardContentOnly();
    };

    window.tbMarkCard = function(isLearned) {
        const items = getTraBaiFilteredItems();
        if (items.length === 0) return;
        const tbs = window.traBaiState;
        const item = items[tbs.cardIndex];
        if (!item) return;

        if (isLearned) {
            tbs.learnedIds.add(item.id);
        } else {
            tbs.learnedIds.delete(item.id);
        }
        saveTraBaiLearned();

        // Update stats bar
        const totalCount = (getTraBaiFilteredItems() || []).length;
        const learnedCount = tbs.learnedIds.size;
        const percent = Math.min(100, Math.round((learnedCount / totalCount) * 100));

        const learnedCountEl = document.getElementById("tb-learned-count");
        const progressFillEl = document.getElementById("tb-progress-fill");
        if (learnedCountEl) learnedCountEl.textContent = learnedCount;
        if (progressFillEl) progressFillEl.style.width = `${percent}%`;

        // Auto move to next card
        window.tbNextCard();
    };

    // ================= QUIZ MODE (TRẮC NGHIỆM) =================
    window.tbRenderQuizView = function(workspace) {
        const tbs = window.traBaiState;

        // If quiz is finished, show result screen
        if (tbs.quizFinished && tbs.quizQuestions.length > 0) {
            window.tbRenderQuizResults(workspace);
            return;
        }

        // If no active quiz, show setup start screen
        if (!tbs.quizQuestions || tbs.quizQuestions.length === 0) {
            const items = getTraBaiFilteredItems();
            let secTitleText = "TRANH 1 NGƯỜI";
            if (state.part01ActiveSection === "dang_02") secTitleText = "TRANH NHIỀU NGƯỜI";
            else if (state.part01ActiveSection === "dang_03") secTitleText = "TRANH MÔ TẢ VẬT";

            const batchChipsHtml = generatePart1BatchChips(items.length, tbs.quizBatch, 'window.tbSelectQuizBatch');

            workspace.innerHTML = `
                <div style="background: #ffffff; border: 1.5px solid #e2e8f0; border-radius: 18px; padding: 40px 30px; text-align: center; max-width: 700px; margin: 0 auto; box-shadow: 0 4px 20px rgba(0,0,0,0.04);">
                    <div style="font-size: 3.2rem; margin-bottom: 12px;">⚡</div>
                    <h3 style="font-size: 1.5rem; font-weight: 800; color: #0f172a; margin-bottom: 10px;">
                        TRẮC NGHIỆM PHẢN XẠ TỪ VỰNG: ${secTitleText}
                    </h3>
                    <p style="color: #64748b; font-size: 1.05rem; line-height: 1.6; max-width: 560px; margin: 0 auto 22px auto;">
                        Đọc nghĩa tiếng Việt ➔ Chọn cụm từ tiếng Anh tương ứng. Hệ thống chấm điểm tức thì, phát âm chuẩn và tự động theo dõi tiến độ toàn bài.
                    </p>

                    <!-- Scope selection for Quiz -->
                    <div style="display: flex; flex-direction: column; align-items: center; gap: 10px; margin-bottom: 24px;">
                        <div style="font-size: 0.9rem; font-weight: 700; color: #475569; text-transform: uppercase;">Chọn phạm vi trả bài:</div>
                        <div style="display: flex; gap: 10px; justify-content: center; flex-wrap: wrap;">
                            ${batchChipsHtml}
                        </div>
                    </div>

                    <button type="button" onclick="window.tbStartQuiz()" style="background: linear-gradient(135deg, var(--accent-strong), #2d6f62); color: white; border: none; padding: 14px 38px; border-radius: 12px; font-size: 1.15rem; font-weight: 800; cursor: pointer; box-shadow: 0 4px 16px rgba(37,99,235,0.3); transition: all 0.2s;" onmouseover="this.style.transform='scale(1.03)'" onmouseout="this.style.transform='scale(1)'">
                        🚀 BẮT ĐẦU TRẢ BÀI NGAY
                    </button>
                </div>
            `;
            return;
        }

        // Active Quiz Question View
        const qIndex = tbs.quizIndex;
        const q = tbs.quizQuestions[qIndex];
        if (!q) {
            tbs.quizFinished = true;
            window.tbRenderQuizView(workspace);
            return;
        }

        const labels = ['A', 'B', 'C', 'D'];
        let optionsHtml = '';
        q.options.forEach((opt, idx) => {
            const letter = labels[idx];
            optionsHtml += `
                <button type="button" class="tb-quiz-opt" data-id="${opt.id}" onclick="window.tbAnswerQuiz(${opt.id}, ${q.item.id}, this)">
                    <span class="tb-quiz-letter">${letter}</span>
                    <span style="flex: 1;">${opt.en}</span>
                </button>
            `;
        });

        const progressPercent = Math.round(((qIndex + 1) / tbs.quizQuestions.length) * 100);

        workspace.innerHTML = `
            <div style="max-width: 720px; margin: 0 auto; display: flex; flex-direction: column; gap: 20px;">
                <!-- Quiz Progress Bar & Header -->
                <div style="background: #ffffff; border: 1.5px solid #e2e8f0; border-radius: 14px; padding: 16px 22px; display: flex; flex-direction: column; gap: 8px; box-shadow: 0 2px 8px rgba(0,0,0,0.03);">
                    <div style="display: flex; justify-content: space-between; align-items: center;">
                        <div style="display: flex; align-items: center; gap: 12px;">
                            <span style="font-weight: 800; color: var(--accent-ink); font-size: 1.15rem;">CÂU ${qIndex + 1} / ${tbs.quizQuestions.length}</span>
                            <span style="background: #f1f5f9; color: #64748b; padding: 3px 10px; border-radius: 20px; font-size: 0.82rem; font-weight: 700;">
                                ${q.item.category}
                            </span>
                        </div>
                        <div style="font-weight: 800; color: #16a34a; font-size: 1.1rem; display: flex; align-items: center; gap: 6px;">
                            <span>Điểm:</span> <span id="tb-quiz-score-val" style="background: #dcfce7; padding: 2px 10px; border-radius: 8px;">${tbs.quizScore}</span>
                        </div>
                    </div>
                    <!-- Visual Progress Line -->
                    <div style="width: 100%; background: #e2e8f0; height: 6px; border-radius: 4px; overflow: hidden;">
                        <div style="width: ${progressPercent}%; height: 100%; background: linear-gradient(90deg, var(--accent-strong), #5f9a8b); transition: width 0.3s ease;"></div>
                    </div>
                </div>

                <!-- Prompt Card -->
                <div style="background: #ffffff; border: 1.5px solid #e2e8f0; border-radius: 16px; padding: 30px; box-shadow: 0 4px 16px rgba(0,0,0,0.04); display: flex; flex-direction: column; align-items: center; text-align: center; gap: 14px;">
                    <div style="font-size: 0.88rem; font-weight: 700; color: #64748b; text-transform: uppercase; letter-spacing: 0.05em;">
                        Từ / Cụm từ tiếng Anh tương ứng với nghĩa:
                    </div>
                    <div style="font-size: 2.1rem; font-weight: 800; color: #0f172a; line-height: 1.35;">
                        "${q.item.vi}"
                    </div>
                    <div style="font-size: 0.85rem; color: #94a3b8; margin-top: 2px;">
                        Nguồn: ${q.item.source} (Slide ${q.item.slide})
                    </div>
                </div>

                <!-- 4 Options -->
                <div id="tb-quiz-options-box" style="display: flex; flex-direction: column; gap: 12px;">
                    ${optionsHtml}
                </div>

                <!-- Evaluation & Next Button (Hidden until chosen) -->
                <div id="tb-quiz-feedback-box" style="display: none; flex-direction: column; gap: 12px;">
                    <div id="tb-quiz-result-banner" style="padding: 14px 20px; border-radius: 12px; font-weight: 700; font-size: 1.05rem; display: flex; align-items: center; justify-content: space-between;"></div>
                    <button type="button" id="tb-quiz-next-btn" onclick="window.tbNextQuizQuestion()" style="background: var(--accent-strong); color: white; border: none; padding: 14px 24px; border-radius: 12px; font-size: 1.05rem; font-weight: 800; cursor: pointer; display: flex; align-items: center; justify-content: center; gap: 8px; box-shadow: 0 4px 12px rgba(37,99,235,0.25);">
                        <span>${qIndex + 1 === tbs.quizQuestions.length ? 'XEM KẾT QUẢ' : 'CÂU TIẾP THEO (Enter)'}</span>
                        <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="m9 18 6-6 6 6"/></svg>
                    </button>
                </div>
            </div>
        `;
    };

    window.tbSelectQuizBatch = function(batch, btnEl) {
        window.traBaiState.quizBatch = batch;
        const siblings = btnEl.parentElement.querySelectorAll(".tb-scope-chip");
        siblings.forEach(s => s.classList.remove("active"));
        btnEl.classList.add("active");
    };

    window.tbStartQuiz = function(customItems = null) {
        const allData = getTraBaiFilteredItems();
        const tbs = window.traBaiState;
        let pool = customItems;
        if (!pool) {
            pool = slicePart1Batch(allData, tbs.quizBatch);
        }
        if (!pool || pool.length === 0) return;

        const shuffled = shuffleTraBaiArray(pool);

        const questions = shuffled.map(item => {
            const otherItems = allData.filter(d => d.id !== item.id);
            const distractors = shuffleTraBaiArray(otherItems).slice(0, 3);
            const options = shuffleTraBaiArray([item, ...distractors]);
            return {
                item: item,
                options: options
            };
        });

        tbs.quizQuestions = questions;
        tbs.quizIndex = 0;
        tbs.quizScore = 0;
        tbs.quizAnswered = false;
        tbs.quizFinished = false;
        tbs.quizReview = [];

        window.tbRenderQuizView(document.getElementById("tb-active-workspace"));
    };

    window.tbAnswerQuiz = function(chosenId, correctId, btnEl) {
        const tbs = window.traBaiState;
        if (tbs.quizAnswered) return;
        tbs.quizAnswered = true;

        const container = document.getElementById("tb-quiz-options-box");
        if (!container) return;
        const optionsBtns = container.querySelectorAll(".tb-quiz-opt");
        const isCorrect = chosenId === correctId;
        const currentQ = tbs.quizQuestions[tbs.quizIndex];

        optionsBtns.forEach(btn => {
            btn.style.pointerEvents = 'none';
            const optId = parseInt(btn.getAttribute("data-id"));
            if (optId === correctId) {
                btn.classList.add("correct");
            } else if (optId === chosenId && !isCorrect) {
                btn.classList.add("incorrect");
            } else {
                btn.style.opacity = '0.5';
            }
        });

        if (isCorrect) {
            if (window.SoundEffects) window.SoundEffects.playCorrect();
            tbs.quizScore++;
            const scoreValEl = document.getElementById("tb-quiz-score-val");
            if (scoreValEl) scoreValEl.textContent = tbs.quizScore;
            // Mark learned
            tbs.learnedIds.add(currentQ.item.id);
            saveTraBaiLearned();
        } else {
            if (window.SoundEffects) window.SoundEffects.playWrong();
        }

        // Save to review history
        tbs.quizReview.push({
            q: currentQ,
            chosenId: chosenId,
            isCorrect: isCorrect
        });

        // Play audio pronunciation of the correct English phrase
        playTTS(currentQ.item.en);

        // Show feedback banner & Next button
        const feedbackBox = document.getElementById("tb-quiz-feedback-box");
        const banner = document.getElementById("tb-quiz-result-banner");
        if (feedbackBox && banner) {
            if (isCorrect) {
                banner.style.background = "#dcfce7";
                banner.style.color = "#15803d";
                banner.style.border = "1.5px solid #86efac";
                banner.innerHTML = `
                    <span>🎉 <strong>Chính xác!</strong> +1 điểm</span>
                    <button type="button" onclick="playTTS('${currentQ.item.en.replace(/'/g, "\\'")}', event)" style="background: white; border: 1px solid #86efac; border-radius: 8px; padding: 4px 10px; cursor: pointer; color: #15803d; font-weight: 700; display: inline-flex; align-items: center; gap: 4px;">
                        🔊 Nghe lại
                    </button>
                `;
            } else {
                banner.style.background = "#fee2e2";
                banner.style.color = "#b91c1c";
                banner.style.border = "1.5px solid #fca5a5";
                banner.innerHTML = `
                    <span>❌ <strong>Chưa chính xác!</strong> Đáp án đúng: <em>${currentQ.item.en}</em></span>
                    <button type="button" onclick="playTTS('${currentQ.item.en.replace(/'/g, "\\'")}', event)" style="background: white; border: 1px solid #fca5a5; border-radius: 8px; padding: 4px 10px; cursor: pointer; color: #b91c1c; font-weight: 700; display: inline-flex; align-items: center; gap: 4px;">
                        🔊 Nghe phát âm
                    </button>
                `;
            }
            feedbackBox.style.display = "flex";

            // Focus next button for easy Enter keypress
            setTimeout(() => {
                const nextBtn = document.getElementById("tb-quiz-next-btn");
                if (nextBtn) nextBtn.focus();
            }, 100);
        }
    };

    window.tbNextQuizQuestion = function() {
        const tbs = window.traBaiState;
        tbs.quizAnswered = false;
        tbs.quizIndex++;
        if (tbs.quizIndex >= tbs.quizQuestions.length) {
            tbs.quizFinished = true;
        }
        window.tbRenderQuizView(document.getElementById("tb-active-workspace"));
    };

    window.tbRenderQuizResults = function(workspace) {
        const tbs = window.traBaiState;
        const total = tbs.quizQuestions.length;
        const score = tbs.quizScore;
        const percent = Math.round((score / total) * 100);

        let icon = "🏆";
        let message = "Xuất sắc! Bạn đã làm chủ hoàn hảo các cụm từ vựng này!";
        let color = "#15803d";
        if (percent < 50) {
            icon = "💪";
            message = "Cần ôn tập thêm! Hãy dùng chế độ Flashcard hoặc Nghe gõ chữ để củng cố nhé!";
            color = "#dc2626";
        } else if (percent < 80) {
            icon = "👏";
            message = "Rất tốt! Bạn nắm khá vững từ vựng bài học!";
            color = "var(--accent-ink)";
        }

        const wrongQuestions = tbs.quizReview.filter(r => !r.isCorrect);

        let reviewListHtml = '';
        tbs.quizReview.forEach((r, idx) => {
            const correctOpt = r.q.item;
            const chosenOpt = r.q.options.find(o => o.id === r.chosenId);
            reviewListHtml += `
                <div style="background: #ffffff; border: 1.5px solid ${r.isCorrect ? '#86efac' : '#fca5a5'}; border-radius: 12px; padding: 14px 18px; display: flex; justify-content: space-between; align-items: center; gap: 12px; flex-wrap: wrap;">
                    <div style="display: flex; flex-direction: column; gap: 4px;">
                        <div style="font-weight: 700; color: #0f172a; font-size: 1.05rem;">
                            Câu ${idx + 1}: "${r.q.item.vi}"
                        </div>
                        <div style="font-size: 0.95rem; color: #166534; font-weight: 600;">
                            ✔ Đáp án đúng: <strong>${correctOpt.en}</strong>
                        </div>
                        ${!r.isCorrect ? `
                            <div style="font-size: 0.9rem; color: #dc2626;">
                                ✖ Bạn đã chọn: ${chosenOpt ? chosenOpt.en : 'Không chọn'}
                            </div>
                        ` : ''}
                    </div>
                    <button type="button" onclick="playTTS('${correctOpt.en.replace(/'/g, "\\'")}', event)" style="background: #f8fafc; border: 1px solid #cbd5e1; border-radius: 8px; padding: 6px 12px; font-weight: 700; color: #0284c7; cursor: pointer; display: inline-flex; align-items: center; gap: 4px;">
                        🔊 Nghe
                    </button>
                </div>
            `;
        });

        workspace.innerHTML = `
            <div style="max-width: 720px; margin: 0 auto; display: flex; flex-direction: column; gap: 24px;">
                <!-- Final Score Card -->
                <div style="background: #ffffff; border: 1.5px solid #e2e8f0; border-radius: 20px; padding: 36px 30px; text-align: center; box-shadow: 0 8px 30px rgba(0,0,0,0.06);">
                    <div style="font-size: 3.5rem; margin-bottom: 8px;">${icon}</div>
                    <h2 style="font-size: 1.8rem; font-weight: 800; color: #0f172a; margin-bottom: 8px;">KẾT QUẢ TRẢ BÀI TRẮC NGHIỆM</h2>
                    <div style="font-size: 2.8rem; font-weight: 900; color: ${color}; line-height: 1.2; margin-bottom: 8px;">
                        ${score} / ${total}
                    </div>
                    <div style="font-size: 1.15rem; font-weight: 700; color: #475569; margin-bottom: 12px;">
                        Độ chính xác: <strong>${percent}%</strong>
                    </div>
                    <p style="color: #64748b; font-size: 1.05rem; max-width: 480px; margin: 0 auto 24px auto;">
                        ${message}
                    </p>

                    <!-- Buttons -->
                    <div style="display: flex; justify-content: center; gap: 14px; flex-wrap: wrap;">
                        <button type="button" onclick="window.tbStartQuiz()" style="background: var(--accent-strong); color: white; border: none; padding: 12px 24px; border-radius: 10px; font-weight: 800; font-size: 0.98rem; cursor: pointer; display: inline-flex; align-items: center; gap: 8px;">
                            🔄 Làm lại đề mới
                        </button>
                        ${wrongQuestions.length > 0 ? `
                        <button type="button" onclick="window.tbRetryWrongQuestions()" style="background: #fee2e2; color: #b91c1c; border: 1.5px solid #fca5a5; padding: 12px 22px; border-radius: 10px; font-weight: 800; font-size: 0.98rem; cursor: pointer; display: inline-flex; align-items: center; gap: 8px;">
                            🎯 Ôn lại ${wrongQuestions.length} câu làm sai
                        </button>
                        ` : ''}
                        <button type="button" onclick="window.tbSetMode('dictation')" style="background: #0284c7; color: white; border: none; padding: 12px 22px; border-radius: 10px; font-weight: 800; font-size: 0.98rem; cursor: pointer;">
                            ✍️ Chuyển sang Nghe & Gõ chữ
                        </button>
                    </div>
                </div>

                <!-- Review Section -->
                <div style="display: flex; flex-direction: column; gap: 10px;">
                    <div style="font-size: 1.1rem; font-weight: 800; color: #334155; padding-left: 4px;">
                        CHI TIẾT BÀI LÀM:
                    </div>
                    ${reviewListHtml}
                </div>
            </div>
        `;
    };

    window.tbRetryWrongQuestions = function() {
        const tbs = window.traBaiState;
        const wrongItems = tbs.quizReview.filter(r => !r.isCorrect).map(r => r.q.item);
        if (wrongItems.length > 0) {
            window.tbStartQuiz(wrongItems);
        }
    };

    // ================= DICTATION MODE (NGHE & GÕ CHỮ) =================
    window.tbSelectDictBatch = function(batch, btnEl) {
        window.traBaiState.dictBatch = batch;
        const siblings = btnEl.parentElement.querySelectorAll(".tb-scope-chip");
        siblings.forEach(s => s.classList.remove("active"));
        btnEl.classList.add("active");
    };

    window.tbStartDictation = function(customItems = null) {
        const allData = getTraBaiFilteredItems();
        const tbs = window.traBaiState;
        let pool = customItems;
        if (!pool) {
            pool = slicePart1Batch(allData, tbs.dictBatch);
        }
        if (!pool || pool.length === 0) return;

        tbs.dictQuestions = shuffleTraBaiArray(pool);
        tbs.dictIndex = 0;
        tbs.dictScore = 0;
        tbs.dictAnswered = false;
        tbs.dictFinished = false;
        tbs.dictReview = [];

        window.tbRenderDictationView(document.getElementById("tb-active-workspace"));
    };

    window.tbRenderDictationView = function(workspace) {
        const tbs = window.traBaiState;

        // If dictation finished, show result screen
        if (tbs.dictFinished && tbs.dictQuestions.length > 0) {
            window.tbRenderDictResults(workspace);
            return;
        }

        // If not started yet, show setup screen
        if (!tbs.dictQuestions || tbs.dictQuestions.length === 0) {
            const items = getTraBaiFilteredItems();
            let secTitleText = "TRANH 1 NGƯỜI";
            if (state.part01ActiveSection === "dang_02") secTitleText = "TRANH NHIỀU NGƯỜI";
            else if (state.part01ActiveSection === "dang_03") secTitleText = "TRANH MÔ TẢ VẬT";

            const batchChipsHtml = generatePart1BatchChips(items.length, tbs.dictBatch, 'window.tbSelectDictBatch');

            workspace.innerHTML = `
                <div style="background: #ffffff; border: 1.5px solid #e2e8f0; border-radius: 18px; padding: 40px 30px; text-align: center; max-width: 700px; margin: 0 auto; box-shadow: 0 4px 20px rgba(0,0,0,0.04);">
                    <div style="font-size: 3.2rem; margin-bottom: 12px;">✍️</div>
                    <h3 style="font-size: 1.5rem; font-weight: 800; color: #0f172a; margin-bottom: 10px;">
                        NGHE VÀ GÕ CHỮ (DICTATION - ${items.length} CỤM TỪ)
                    </h3>
                    <p style="color: #64748b; font-size: 1.05rem; line-height: 1.6; max-width: 560px; margin: 0 auto 22px auto;">
                        Luyện tập nghe phát âm và gõ lại chính xác từng từ / cụm từ tiếng Anh. Phương pháp này giúp khắc phục triệt để lỗi nghe thiếu âm cuối (ending sounds) và nhớ mặt chữ chuẩn xác.
                    </p>

                    <div style="display: flex; flex-direction: column; align-items: center; gap: 10px; margin-bottom: 24px;">
                        <div style="font-size: 0.9rem; font-weight: 700; color: #475569; text-transform: uppercase;">Chọn phạm vi luyện gõ:</div>
                        <div style="display: flex; gap: 10px; justify-content: center; flex-wrap: wrap;">
                            ${batchChipsHtml}
                        </div>
                    </div>

                    <button type="button" onclick="window.tbStartDictation()" style="background: linear-gradient(135deg, #0284c7, #0369a1); color: white; border: none; padding: 14px 38px; border-radius: 12px; font-size: 1.15rem; font-weight: 800; cursor: pointer; box-shadow: 0 4px 16px rgba(2,132,199,0.3); transition: all 0.2s;" onmouseover="this.style.transform='scale(1.03)'" onmouseout="this.style.transform='scale(1)'">
                        🚀 BẮT ĐẦU NGHE & GÕ CHỮ
                    </button>
                </div>
            `;
            return;
        }

        const dIndex = tbs.dictIndex;
        const currentItem = tbs.dictQuestions[dIndex];
        if (!currentItem) {
            tbs.dictFinished = true;
            window.tbRenderDictationView(workspace);
            return;
        }

        const progressPercent = Math.round(((dIndex + 1) / tbs.dictQuestions.length) * 100);

        workspace.innerHTML = `
            <div class="tb-dict-container">
                <!-- Header with Progress -->
                <div style="background: #ffffff; border: 1.5px solid #e2e8f0; border-radius: 14px; padding: 16px 22px; display: flex; flex-direction: column; gap: 8px; box-shadow: 0 2px 8px rgba(0,0,0,0.03);">
                    <div style="display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 10px;">
                        <div style="display: flex; align-items: center; gap: 12px;">
                            <span style="font-weight: 800; color: #0284c7; font-size: 1.15rem;">CÂU ${dIndex + 1} / ${tbs.dictQuestions.length}</span>
                            <span style="background: #f1f5f9; color: #64748b; padding: 3px 10px; border-radius: 20px; font-size: 0.82rem; font-weight: 700;">
                                ${currentItem.category}
                            </span>
                        </div>
                        <div style="display: flex; align-items: center; gap: 16px;">
                            <label style="display: inline-flex; align-items: center; gap: 6px; font-size: 0.88rem; font-weight: 600; color: #475569; cursor: pointer; user-select: none;">
                                <input type="checkbox" id="tb-dict-autoplay-cb" ${tbs.dictAutoPlay ? 'checked' : ''} onchange="window.tbToggleDictAutoPlay(this.checked)" style="cursor: pointer; width: 16px; height: 16px;">
                                <span>Tự động phát âm</span>
                            </label>
                            <div style="font-weight: 800; color: #16a34a; font-size: 1.05rem; display: flex; align-items: center; gap: 6px;">
                                <span>Đúng:</span> <span id="tb-dict-score-val" style="background: #dcfce7; padding: 2px 10px; border-radius: 8px;">${tbs.dictScore}</span>
                            </div>
                        </div>
                    </div>
                    <!-- Progress line -->
                    <div style="width: 100%; background: #e2e8f0; height: 6px; border-radius: 4px; overflow: hidden;">
                        <div style="width: ${progressPercent}%; height: 100%; background: linear-gradient(90deg, #0284c7, #38bdf8); transition: width 0.3s ease;"></div>
                    </div>
                </div>

                <!-- Main Dictation Card -->
                <div class="tb-dict-card">
                    <!-- Audio Playback Buttons -->
                    <div style="display: flex; flex-direction: column; align-items: center; gap: 12px;">
                        <button type="button" class="tb-dict-audio-btn" onclick="playTTS('${currentItem.en.replace(/'/g, "\\'")}', event)">
                            <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"></polygon><path d="M19.07 4.93a10 10 0 0 1 0 14.14M15.54 8.46a5 5 0 0 1 0 7.07"></path></svg>
                            <span>Bấm để nghe phát âm</span>
                        </button>
                        <div style="display: flex; gap: 10px; align-items: center;">
                            <button type="button" class="tb-dict-slow-btn" onclick="playTTS('${currentItem.en.replace(/'/g, "\\'")}', event, 0.78)" title="Nghe với tốc độ chậm hơn">
                                <span>🐢</span> Nghe chậm (0.8x)
                            </button>
                            <span style="font-size: 0.8rem; color: #94a3b8;">Phím tắt: Ctrl + Space để nghe lại</span>
                        </div>
                    </div>

                    <!-- Meaning Hint -->
                    <div style="background: #f8fafc; border: 1px dashed #cbd5e1; border-radius: 12px; padding: 12px 20px; max-width: 560px; width: 100%;">
                        <div style="font-size: 0.85rem; font-weight: 700; color: #64748b; text-transform: uppercase; margin-bottom: 4px;">
                            💡 Gợi ý nghĩa tiếng Việt:
                        </div>
                        <div style="font-size: 1.35rem; font-weight: 800; color: #166534;">
                            "${currentItem.vi}"
                        </div>
                        <div style="font-size: 0.82rem; color: #94a3b8; margin-top: 4px;">
                            ${currentItem.source} (Slide ${currentItem.slide})
                        </div>
                    </div>

                    <!-- Typing Input Field -->
                    <div style="width: 100%; max-width: 620px; display: flex; flex-direction: column; gap: 12px;">
                        <input type="text" id="tb-dict-input" class="tb-dict-input" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false" placeholder="Gõ từ hoặc cụm từ bạn nghe được tại đây... (Nhấn Enter)" onkeydown="window.tbHandleDictInputKeydown(event)">
                        
                        <div id="tb-dict-action-buttons" style="display: flex; justify-content: center; gap: 12px;">
                            <button type="button" id="tb-dict-submit-btn" onclick="window.tbCheckDictation()" style="background: var(--accent-strong); color: white; border: none; padding: 12px 28px; border-radius: 10px; font-weight: 800; font-size: 1rem; cursor: pointer; display: inline-flex; align-items: center; gap: 6px; box-shadow: 0 4px 12px rgba(37,99,235,0.25);">
                                <span>Kiểm tra (Enter)</span>
                            </button>
                            <button type="button" onclick="window.tbSkipDictation()" style="background: #ffffff; color: #64748b; border: 1.5px solid #cbd5e1; padding: 12px 20px; border-radius: 10px; font-weight: 700; font-size: 0.95rem; cursor: pointer;">
                                <span>Xem đáp án</span>
                            </button>
                        </div>
                    </div>

                    <!-- Result Feedback Area (Hidden initially) -->
                    <div id="tb-dict-feedback-area" style="display: none; width: 100%; max-width: 620px;"></div>
                </div>
            </div>
        `;

        // Auto-focus input
        setTimeout(() => {
            const input = document.getElementById("tb-dict-input");
            if (input) input.focus();
        }, 100);

        // Auto-play audio if enabled
        if (tbs.dictAutoPlay) {
            setTimeout(() => {
                playTTS(currentItem.en);
            }, 250);
        }
    };

    window.tbCheckDictation = function() {
        const tbs = window.traBaiState;
        if (tbs.dictAnswered) return;

        const inputEl = document.getElementById("tb-dict-input");
        if (!inputEl) return;
        const userInput = inputEl.value.trim();
        const currentItem = tbs.dictQuestions[tbs.dictIndex];
        if (!currentItem) return;

        tbs.dictAnswered = true;
        inputEl.disabled = true;

        const normUser = normalizeDictationText(userInput);
        const normTarget = normalizeDictationText(currentItem.en);
        const isMatch = normUser === normTarget;

        if (isMatch) {
            if (window.SoundEffects) window.SoundEffects.playCorrect();
            tbs.dictScore++;
            const scoreEl = document.getElementById("tb-dict-score-val");
            if (scoreEl) scoreEl.textContent = tbs.dictScore;
            // Mark learned
            tbs.learnedIds.add(currentItem.id);
            saveTraBaiLearned();
        } else {
            if (window.SoundEffects) window.SoundEffects.playWrong();
        }

        tbs.dictReview.push({
            item: currentItem,
            userInput: userInput,
            isCorrect: isMatch
        });

        // Hide action buttons
        const actionBtns = document.getElementById("tb-dict-action-buttons");
        if (actionBtns) actionBtns.style.display = "none";

        // Show feedback banner
        const fbArea = document.getElementById("tb-dict-feedback-area");
        if (fbArea) {
            if (isMatch) {
                fbArea.innerHTML = `
                    <div class="tb-dict-result-box tb-dict-result-correct">
                        <div style="display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 8px;">
                            <div style="font-size: 1.15rem; font-weight: 800;">
                                🎉 Chính xác 100%! Xuất sắc!
                            </div>
                            <button type="button" onclick="playTTS('${currentItem.en.replace(/'/g, "\\'")}', event)" style="background: white; border: 1px solid #86efac; border-radius: 8px; padding: 4px 10px; cursor: pointer; color: #166534; font-weight: 700; display: inline-flex; align-items: center; gap: 4px;">
                                🔊 Nghe lại
                            </button>
                        </div>
                        <div style="font-size: 1.35rem; font-weight: 800; color: #15803d; margin: 4px 0;">
                            "${currentItem.en}"
                        </div>
                        <button type="button" id="tb-dict-next-btn" onclick="window.tbNextDictQuestion()" style="background: #16a34a; color: white; border: none; padding: 12px 24px; border-radius: 10px; font-weight: 800; font-size: 1.05rem; cursor: pointer; display: flex; align-items: center; justify-content: center; gap: 8px; margin-top: 6px; box-shadow: 0 4px 12px rgba(22,163,74,0.3);">
                            <span>${tbs.dictIndex + 1 === tbs.dictQuestions.length ? 'XEM KẾT QUẢ' : 'CÂU TIẾP THEO (Enter)'}</span>
                            <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="m9 18 6-6 6 6"/></svg>
                        </button>
                    </div>
                `;
            } else {
                playTTS(currentItem.en);
                fbArea.innerHTML = `
                    <div class="tb-dict-result-box tb-dict-result-wrong">
                        <div style="font-size: 1.15rem; font-weight: 800;">
                            ❌ Chưa chính xác!
                        </div>
                        <div style="font-size: 1.05rem; margin-top: 4px;">
                            Bạn đã gõ: <strong style="color: #b91c1c; text-decoration: line-through;">${userInput || '(Chưa nhập)'}</strong>
                        </div>
                        <div style="font-size: 1.1rem; margin-top: 4px; display: flex; align-items: center; gap: 8px; flex-wrap: wrap;">
                            Đáp án đúng: <strong style="color: #166534; font-size: 1.35rem; background: #dcfce7; padding: 2px 8px; border-radius: 6px;">${currentItem.en}</strong>
                            <button type="button" onclick="playTTS('${currentItem.en.replace(/'/g, "\\'")}', event)" style="background: white; border: 1px solid #cbd5e1; border-radius: 8px; padding: 4px 8px; cursor: pointer;">🔊</button>
                        </div>
                        <div style="display: flex; gap: 10px; margin-top: 10px; flex-wrap: wrap;">
                            <button type="button" onclick="window.tbRetryCurrentDictQuestion()" style="background: #ffffff; color: #b91c1c; border: 1.5px solid #fca5a5; padding: 10px 18px; border-radius: 8px; font-weight: 800; font-size: 0.95rem; cursor: pointer;">
                                🔄 Gõ lại câu này
                            </button>
                            <button type="button" id="tb-dict-next-btn" onclick="window.tbNextDictQuestion()" style="background: var(--accent-strong); color: white; border: none; padding: 10px 22px; border-radius: 8px; font-weight: 800; font-size: 0.95rem; cursor: pointer; display: flex; align-items: center; gap: 6px;">
                                <span>${tbs.dictIndex + 1 === tbs.dictQuestions.length ? 'XEM KẾT QUẢ' : 'CÂU TIẾP THEO (Enter)'}</span>
                                <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="m9 18 6-6 6 6"/></svg>
                            </button>
                        </div>
                    </div>
                `;
            }
            fbArea.style.display = "block";

            // Focus next button
            setTimeout(() => {
                const nextBtn = document.getElementById("tb-dict-next-btn");
                if (nextBtn) nextBtn.focus();
            }, 100);
        }
    };

    window.tbSkipDictation = function() {
        const inputEl = document.getElementById("tb-dict-input");
        if (inputEl) inputEl.value = "";
        window.tbCheckDictation();
    };

    window.tbRetryCurrentDictQuestion = function() {
        const tbs = window.traBaiState;
        tbs.dictAnswered = false;
        if (tbs.dictReview.length > 0 && tbs.dictReview[tbs.dictReview.length - 1].item.id === tbs.dictQuestions[tbs.dictIndex].id) {
            tbs.dictReview.pop();
        }
        window.tbRenderDictationView(document.getElementById("tb-active-workspace"));
    };

    window.tbNextDictQuestion = function() {
        const tbs = window.traBaiState;
        tbs.dictAnswered = false;
        tbs.dictIndex++;
        if (tbs.dictIndex >= tbs.dictQuestions.length) {
            tbs.dictFinished = true;
        }
        window.tbRenderDictationView(document.getElementById("tb-active-workspace"));
    };

    window.tbToggleDictAutoPlay = function(checked) {
        window.traBaiState.dictAutoPlay = checked;
    };

    window.tbHandleDictInputKeydown = function(e) {
        if (e.key === "Enter") {
            e.preventDefault();
            const tbs = window.traBaiState;
            if (!tbs.dictAnswered) {
                window.tbCheckDictation();
            } else {
                window.tbNextDictQuestion();
            }
        }
    };

    window.tbRenderDictResults = function(workspace) {
        const tbs = window.traBaiState;
        const total = tbs.dictQuestions.length;
        const score = tbs.dictScore;
        const percent = Math.round((score / total) * 100);

        let icon = "🏆";
        let message = "Xuất sắc! Bạn đã gõ chính xác gần như toàn bộ từ vựng!";
        let color = "#15803d";
        if (percent < 50) {
            icon = "💪";
            message = "Cần luyện tập thêm! Hãy nghe kỹ các âm cuối (ending sounds) và luyện lại nhé!";
            color = "#dc2626";
        } else if (percent < 80) {
            icon = "👏";
            message = "Rất tốt! Khả năng nghe và phản xạ chữ viết của bạn rất ấn tượng!";
            color = "var(--accent-ink)";
        }

        const wrongQuestions = tbs.dictReview.filter(r => !r.isCorrect);

        let reviewListHtml = '';
        tbs.dictReview.forEach((r, idx) => {
            reviewListHtml += `
                <div style="background: #ffffff; border: 1.5px solid ${r.isCorrect ? '#86efac' : '#fca5a5'}; border-radius: 12px; padding: 14px 18px; display: flex; justify-content: space-between; align-items: center; gap: 12px; flex-wrap: wrap;">
                    <div style="display: flex; flex-direction: column; gap: 4px;">
                        <div style="font-weight: 700; color: #0f172a; font-size: 1.05rem;">
                            Câu ${idx + 1}: "${r.item.vi}"
                        </div>
                        <div style="font-size: 0.95rem; color: #166534; font-weight: 600;">
                            ✔ Cụm chuẩn: <strong>${r.item.en}</strong>
                        </div>
                        ${!r.isCorrect ? `
                            <div style="font-size: 0.9rem; color: #dc2626;">
                                ✖ Bạn đã gõ: ${r.userInput || '(Bỏ qua)'}
                            </div>
                        ` : ''}
                    </div>
                    <button type="button" onclick="playTTS('${r.item.en.replace(/'/g, "\\'")}', event)" style="background: #f8fafc; border: 1px solid #cbd5e1; border-radius: 8px; padding: 6px 12px; font-weight: 700; color: #0284c7; cursor: pointer; display: inline-flex; align-items: center; gap: 4px;">
                        🔊 Nghe
                    </button>
                </div>
            `;
        });

        workspace.innerHTML = `
            <div style="max-width: 720px; margin: 0 auto; display: flex; flex-direction: column; gap: 24px;">
                <div style="background: #ffffff; border: 1.5px solid #e2e8f0; border-radius: 20px; padding: 36px 30px; text-align: center; box-shadow: 0 8px 30px rgba(0,0,0,0.06);">
                    <div style="font-size: 3.5rem; margin-bottom: 8px;">${icon}</div>
                    <h2 style="font-size: 1.8rem; font-weight: 800; color: #0f172a; margin-bottom: 8px;">KẾT QUẢ NGHE & GÕ CHỮ</h2>
                    <div style="font-size: 2.8rem; font-weight: 900; color: ${color}; line-height: 1.2; margin-bottom: 8px;">
                        ${score} / ${total}
                    </div>
                    <div style="font-size: 1.15rem; font-weight: 700; color: #475569; margin-bottom: 12px;">
                        Độ chính xác: <strong>${percent}%</strong>
                    </div>
                    <p style="color: #64748b; font-size: 1.05rem; max-width: 480px; margin: 0 auto 24px auto;">
                        ${message}
                    </p>

                    <div style="display: flex; justify-content: center; gap: 14px; flex-wrap: wrap;">
                        <button type="button" onclick="window.tbStartDictation()" style="background: #0284c7; color: white; border: none; padding: 12px 24px; border-radius: 10px; font-weight: 800; font-size: 0.98rem; cursor: pointer; display: inline-flex; align-items: center; gap: 8px;">
                            🔄 Luyện lại toàn bộ đề mới
                        </button>
                        ${wrongQuestions.length > 0 ? `
                        <button type="button" onclick="window.tbRetryWrongDictation()" style="background: #fee2e2; color: #b91c1c; border: 1.5px solid #fca5a5; padding: 12px 22px; border-radius: 10px; font-weight: 800; font-size: 0.98rem; cursor: pointer; display: inline-flex; align-items: center; gap: 8px;">
                            🎯 Luyện lại ${wrongQuestions.length} câu đã gõ sai
                        </button>
                        ` : ''}
                        <button type="button" onclick="window.tbSetMode('quiz')" style="background: #f1f5f9; color: #334155; border: 1.5px solid #cbd5e1; padding: 12px 22px; border-radius: 10px; font-weight: 800; font-size: 0.98rem; cursor: pointer;">
                            ⚡ Sang Trắc nghiệm phản xạ
                        </button>
                    </div>
                </div>

                <div style="display: flex; flex-direction: column; gap: 10px;">
                    <div style="font-size: 1.1rem; font-weight: 800; color: #334155; padding-left: 4px;">
                        CHI TIẾT BÀI LÀM:
                    </div>
                    ${reviewListHtml}
                </div>
            </div>
        `;
    };

    window.tbRetryWrongDictation = function() {
        const tbs = window.traBaiState;
        const wrongItems = tbs.dictReview.filter(r => !r.isCorrect).map(r => r.item);
        if (wrongItems.length > 0) {
            window.tbStartDictation(wrongItems);
        }
    };

    // ================= LIST MODE (BẢNG TRA CỨU TOÀN BỘ) =================
    window.tbRenderListView = function(workspace) {
        const allData = getTraBaiFilteredItems();
        const tbs = window.traBaiState;

        // Categories list
        const categories = Array.from(new Set(allData.map(d => d.category)));

        workspace.innerHTML = `
            <div style="display: flex; flex-direction: column; gap: 16px;">
                <!-- Filter & Search Bar -->
                <div style="background: #ffffff; border: 1.5px solid #e2e8f0; border-radius: 14px; padding: 16px 20px; display: flex; gap: 14px; flex-wrap: wrap; align-items: center; justify-content: space-between; box-shadow: 0 2px 8px rgba(0,0,0,0.03);">
                    <div style="flex: 1; min-width: 240px; position: relative;">
                        <input type="text" id="tb-list-search" placeholder="🔍 Tìm kiếm cụm từ tiếng Anh hoặc tiếng Việt..." value="${tbs.searchQuery || ''}" oninput="window.tbFilterList(this.value)" style="width: 100%; padding: 10px 14px; border-radius: 8px; border: 1.5px solid #cbd5e1; font-size: 0.95rem; outline: none;">
                    </div>
                    <div style="display: flex; gap: 10px; align-items: center;">
                        <select id="tb-list-cat-select" onchange="window.tbFilterListCat(this.value)" style="padding: 10px 14px; border-radius: 8px; border: 1.5px solid #cbd5e1; font-size: 0.95rem; font-weight: 600; color: #334155; outline: none; background: white;">
                            <option value="all" ${tbs.categoryFilter === 'all' ? 'selected' : ''}>Tất cả phân loại</option>
                            ${categories.map(c => `<option value="${c}" ${tbs.categoryFilter === c ? 'selected' : ''}>${c}</option>`).join('')}
                        </select>
                    </div>
                </div>

                <!-- Table Container -->
                <div id="tb-list-results-box" style="display: flex; flex-direction: column; gap: 8px;"></div>
            </div>
        `;

        window.tbUpdateListResultsOnly();
    };

    window.tbFilterList = function(query) {
        window.traBaiState.searchQuery = query.trim().toLowerCase();
        window.tbUpdateListResultsOnly();
    };

    window.tbFilterListCat = function(cat) {
        window.traBaiState.categoryFilter = cat;
        window.tbUpdateListResultsOnly();
    };

    window.tbUpdateListResultsOnly = function() {
        const box = document.getElementById("tb-list-results-box");
        if (!box) return;

        const allData = getTraBaiFilteredItems();
        const tbs = window.traBaiState;
        const q = tbs.searchQuery || '';
        const cat = tbs.categoryFilter || 'all';

        let filtered = allData;
        if (cat !== 'all') {
            filtered = filtered.filter(d => d.category === cat);
        }
        if (q) {
            filtered = filtered.filter(d => d.en.toLowerCase().includes(q) || d.vi.toLowerCase().includes(q));
        }

        if (filtered.length === 0) {
            box.innerHTML = `<div style="text-align: center; padding: 40px; color: #94a3b8; font-size: 1.05rem;">Không tìm thấy cụm từ nào phù hợp với từ khóa "${q}".</div>`;
            return;
        }

        let rowsHtml = '';
        filtered.forEach((item, index) => {
            const isLearned = tbs.learnedIds.has(item.id);
            rowsHtml += `
                <div class="tb-list-row" style="padding: 14px 20px; display: flex; align-items: center; justify-content: space-between; gap: 16px; flex-wrap: wrap;">
                    <div style="display: flex; align-items: center; gap: 14px; flex: 1; min-width: 280px;">
                        <span style="font-weight: 800; color: #94a3b8; font-size: 0.9rem; min-width: 32px;">#${item.id}</span>
                        <div style="display: flex; flex-direction: column; gap: 2px;">
                            <div style="display: flex; align-items: center; gap: 8px;">
                                <span style="font-weight: 800; color: #0284c7; font-size: 1.15rem;">${item.en}</span>
                                <span onclick="playTTS('${item.en.replace(/'/g, "\\'")}', event)" style="cursor: pointer; opacity: 0.6; font-size: 1.05rem;" onmouseover="this.style.opacity='1'" onmouseout="this.style.opacity='0.6'" title="Nghe phát âm">🔊</span>
                            </div>
                            <div style="color: #334155; font-size: 1.02rem; font-weight: 500;">
                                ${item.vi}
                            </div>
                        </div>
                    </div>

                    <div style="display: flex; align-items: center; gap: 10px;">
                        <span style="background: ${item.source === 'Bài giảng' ? '#eff6ff' : '#f0fdf4'}; color: ${item.source === 'Bài giảng' ? 'var(--accent-ink)' : '#15803d'}; border: 1px solid ${item.source === 'Bài giảng' ? '#bfdbfe' : '#86efac'}; padding: 4px 10px; border-radius: 14px; font-size: 0.8rem; font-weight: 700;">
                            Slide ${item.slide}
                        </span>
                        <span style="background: #f8fafc; color: #64748b; border: 1px solid #cbd5e1; padding: 4px 10px; border-radius: 14px; font-size: 0.8rem; font-weight: 600;">
                            ${item.category}
                        </span>
                        <button type="button" onclick="window.tbToggleLearnItem(${item.id}, this)" style="border: 1.5px solid ${isLearned ? '#86efac' : '#cbd5e1'}; background: ${isLearned ? '#dcfce7' : '#ffffff'}; color: ${isLearned ? '#15803d' : '#64748b'}; padding: 6px 14px; border-radius: 8px; font-size: 0.85rem; font-weight: 700; cursor: pointer; transition: all 0.2s;" title="Đánh dấu đã thuộc / chưa nhớ">
                            ${isLearned ? '✔️ Đã thuộc' : '○ Chưa nhớ'}
                        </button>
                    </div>
                </div>
            `;
        });

        box.innerHTML = rowsHtml;
    };

    window.tbToggleLearnItem = function(id, btnEl) {
        const tbs = window.traBaiState;
        if (tbs.learnedIds.has(id)) {
            tbs.learnedIds.delete(id);
        } else {
            tbs.learnedIds.add(id);
        }
        saveTraBaiLearned();

        // Update header stats
        const totalCount = (getTraBaiFilteredItems() || []).length;
        const learnedCount = tbs.learnedIds.size;
        const percent = Math.min(100, Math.round((learnedCount / totalCount) * 100));

        const learnedCountEl = document.getElementById("tb-learned-count");
        const progressFillEl = document.getElementById("tb-progress-fill");
        if (learnedCountEl) learnedCountEl.textContent = learnedCount;
        if (progressFillEl) progressFillEl.style.width = `${percent}%`;

        const isLearned = tbs.learnedIds.has(id);
        if (btnEl) {
            btnEl.style.borderColor = isLearned ? '#86efac' : '#cbd5e1';
            btnEl.style.background = isLearned ? '#dcfce7' : '#ffffff';
            btnEl.style.color = isLearned ? '#15803d' : '#64748b';
            btnEl.textContent = isLearned ? '✔️ Đã thuộc' : '○ Chưa nhớ';
        }
    };

    // =============================================================
    // UNIVERSAL DICTATION ENGINE (NGHE CHÉP CHÍNH TẢ)
    // =============================================================
    const dictationResultsStore = {};
    let globalDictationAudio = null;

    function resolveAudioUrl(src) {
        if (!src) return '';
        if (src.startsWith('http://') || src.startsWith('https://') || src.startsWith('media/') || src.startsWith('/')) {
            return src;
        }
        return 'media/' + src;
    }

    function cleanSentenceForSpeech(text) {
        return (text || "")
            .replace(/<[^>]+>/g, "")
            .replace(/[\u2018\u2019\u02BC\u0060\u00B4\u201B]/g, "'")
            .replace(/^\([A-D]\)\s*/i, "")
            .replace(/^[A-D][\.\)]\s*/i, "")
            .replace(/^(M|W|M1|M2|W1|W2|Man|Woman)[\s\-]*(\([A-Za-z]+\))?\s*:\s*/i, "")
            .trim();
    }

    function speakSingleSentence(text, rate = 1.0, onStart, onEnd) {
        const clean = cleanSentenceForSpeech(text);
        if (!clean) {
            if (onEnd) onEnd();
            return;
        }
        if (globalDictationAudio) {
            globalDictationAudio.pause();
            globalDictationAudio.currentTime = 0;
        }
        if ('speechSynthesis' in window) {
            window.speechSynthesis.cancel();
            const utter = new SpeechSynthesisUtterance(clean);
            utter.lang = 'en-US';
            utter.rate = rate || 1.0;
            const voices = window.speechSynthesis.getVoices();
            const enVoice = voices.find(v => v.lang.startsWith('en') && (v.name.includes('Google') || v.name.includes('Natural') || v.name.includes('Samantha') || v.name.includes('Daniel'))) || voices.find(v => v.lang.startsWith('en'));
            if (enVoice) utter.voice = enVoice;
            utter.onstart = () => { if (onStart) onStart(); };
            utter.onend = () => { if (onEnd) onEnd(); };
            utter.onerror = () => { if (onEnd) onEnd(); };
            if (onStart) onStart();
            window.speechSynthesis.speak(utter);
        } else if (typeof window.playTTS === 'function') {
            if (onStart) onStart();
            window.playTTS(clean);
            if (onEnd) setTimeout(onEnd, 2000);
        }
    }

    window.playDictationAudio = function(itemOrAudioSrc, rate = 1.0, sentenceFallback = "") {
        if (typeof itemOrAudioSrc === 'object' && itemOrAudioSrc !== null) {
            const item = itemOrAudioSrc;
            if (item.singleAudio && item.audio && !item.useTTS) {
                const resolved = resolveAudioUrl(item.audio);
                if ('speechSynthesis' in window) window.speechSynthesis.cancel();
                if (globalDictationAudio) {
                    globalDictationAudio.pause();
                    globalDictationAudio.currentTime = 0;
                }
                globalDictationAudio = new Audio(resolved);
                globalDictationAudio.playbackRate = rate;
                globalDictationAudio.play().catch(() => {
                    speakSingleSentence(item.sentence, rate);
                });
            } else {
                speakSingleSentence(item.sentence, rate);
            }
            return;
        }
        if (sentenceFallback) {
            speakSingleSentence(sentenceFallback, rate);
            return;
        }
        if (!itemOrAudioSrc) return;
        const resolved = resolveAudioUrl(itemOrAudioSrc);
        if (globalDictationAudio) {
            globalDictationAudio.pause();
            globalDictationAudio.currentTime = 0;
        }
        globalDictationAudio = new Audio(resolved);
        globalDictationAudio.playbackRate = rate;
        globalDictationAudio.play().catch(e => console.log("Dictation audio play error:", e));
    };

    function computeWordDiff(userInput, targetText) {
        function cleanWord(w) {
            return (w || "")
                .toLowerCase()
                .replace(/[\u2018\u2019\u02BC\u0060\u00B4\u201B]/g, "'")
                .replace(/[^a-z0-9\']/g, "");
        }
        function wordsMatch(w1, w2) {
            if (!w1 || !w2) return false;
            if (w1 === w2) return true;
            // Allow match if only difference is apostrophe (e.g. who's vs whos, don't vs dont)
            if (w1.replace(/'/g, "") === w2.replace(/'/g, "")) return true;
            return false;
        }

        const normalizeStr = str => (str || "")
            .replace(/[\u2018\u2019\u02BC\u0060\u00B4\u201B]/g, "'")
            .replace(/[\u2010-\u2015]/g, "-");

        const userWords = normalizeStr(userInput).trim().split(/\s+/).filter(Boolean);
        const targetWords = normalizeStr(cleanSentenceForSpeech(targetText)).split(/\s+/).filter(Boolean);
        
        const uClean = userWords.map(cleanWord);
        const tClean = targetWords.map(cleanWord);
        
        const m = uClean.length;
        const n = tClean.length;
        const dp = Array.from({length: m + 1}, () => new Array(n + 1).fill(0));
        
        for (let i = 1; i <= m; i++) {
            for (let j = 1; j <= n; j++) {
                if (wordsMatch(uClean[i - 1], tClean[j - 1])) {
                    dp[i][j] = dp[i - 1][j - 1] + 1;
                } else {
                    dp[i][j] = Math.max(dp[i - 1][j], dp[i][j - 1]);
                }
            }
        }
        
        let i = m, j = n;
        const diff = [];
        let correctCount = 0;
        while (i > 0 || j > 0) {
            if (i > 0 && j > 0 && wordsMatch(uClean[i - 1], tClean[j - 1])) {
                diff.unshift({ type: "correct", userWord: userWords[i - 1], targetWord: targetWords[j - 1] });
                correctCount++;
                i--; j--;
            } else if (j > 0 && (i === 0 || dp[i][j - 1] >= dp[i - 1][j])) {
                diff.unshift({ type: "missing", targetWord: targetWords[j - 1] });
                j--;
            } else if (i > 0 && (j === 0 || dp[i][j - 1] < dp[i - 1][j])) {
                diff.unshift({ type: "wrong", userWord: userWords[i - 1] });
                i--;
            }
        }
        const totalEvaluated = Math.max(targetWords.length, diff.length);
        const accuracy = totalEvaluated > 0 ? Math.round((correctCount / totalEvaluated) * 100) : 0;
        return { diff, accuracy, correctCount, totalTargetWords: targetWords.length };
    }

    function renderDiffHtml(diff) {
        if (!diff || diff.length === 0) return '';
        return diff.map(item => {
            if (item.type === 'correct') {
                return `<span class="diff-word correct">${item.userWord}</span>`;
            } else if (item.type === 'wrong') {
                return `<span class="diff-word wrong"><del>${item.userWord}</del></span>`;
            } else if (item.type === 'missing') {
                return `<span class="diff-word missing">${item.targetWord}</span>`;
            }
            return '';
        }).join(' ');
    }

    function renderDictationUI(container, items, config = {}) {
        if (!container) return;
        if (!items || items.length === 0) {
            container.innerHTML = `
                <div style="text-align: center; padding: 48px 20px; color: #64748b; background: #ffffff; border-radius: 16px; border: 1.5px solid #e2e8f0; margin-top: 10px;">
                    <div style="font-size: 2.8rem; margin-bottom: 12px;">🎧</div>
                    <h4 style="font-size: 1.25rem; font-weight: 800; color: #1e293b; margin-bottom: 8px;">Chưa có bài nghe chép chính tả cho mục này</h4>
                    <p style="font-size: 0.95rem; max-width: 500px; margin: 0 auto; line-height: 1.6;">Vui lòng chọn dạng bài hoặc đề thi khác trong menu bên trái để tiếp tục luyện nghe chép chính tả.</p>
                </div>
            `;
            return;
        }

        const stateKey = config.key || ('dict_' + (config.part || 1) + '_' + (config.sectionId || 'default'));
        if (!dictationResultsStore[stateKey]) {
            dictationResultsStore[stateKey] = {};
        }
        const results = dictationResultsStore[stateKey];
        const isP1SV = config.part === 1;
        const svStateKey = stateKey + '_sv';
        if (!dictationResultsStore[svStateKey]) {
            dictationResultsStore[svStateKey] = {};
        }
        const svResults = dictationResultsStore[svStateKey];

        function buildP1Blanks(rawSentence) {
            const s = (rawSentence || "").replace(/[\u2018\u2019]/g, "'").replace(/\s+/g, " ").trim();
            if (!s) return null;
            // Case 1: "There is / There's / There are <noun phrase> <prep/participle...>"
            let m = s.match(/^(There(?:\s+is|\s+are|'s))\s+((?:a|an|some|several|many|no|two|three)?\s*[a-z]+(?:\s+[a-z]+){0,2}?)\s+((?:on|in|at|by|near|next|under|underneath|above|behind|against|across|between|beside|along|around|inside|outside|through|over|from|to|with|into|hanging|sitting|standing|lying|waiting|parked|lined|placed|growing|burning|flowing|floating|walking|talking)\b.*)$/i);
            if (m) {
                return [
                    { type: "text", value: m[1] },
                    { type: "blank", answer: m[2].trim() },
                    { type: "text", value: m[3] },
                ];
            }
            // Case 2: Contracted subject + 's/'re (+ being/been) + MAIN verb
            m = s.match(/^(.+?)('s|'re)\s+((?:being|been)\s+)?([a-z]+(?:ing|ed|en)|set|laid|hung|built|put|shut|read|sold|worn|held|drawn|shown|grown|cut|hit|run|left|made|done|kept|paid|sent|spent|spread|stuck|swept|taught|torn|won|seated|parked|lined|arranged|displayed|stacked|mounted|placed|located)\b(.*)$/i);
            if (m) {
                const aux = m[2] + (m[3] ? " " + m[3].trim() : "");
                return [
                    { type: "blank", answer: m[1].trim() },
                    { type: "text", value: aux, glueLeft: true },
                    { type: "blank", answer: m[4].trim() },
                    { type: "text", value: m[5] || "", glueLeft: /^[.,?!;:]/.test(m[5] || "") },
                ];
            }
            // Case 3: Standard Subject + (is/are/was/were/has/have [not] [being/been]) + MAIN verb
            m = s.match(/^(.+?)\s+((?:is|are|was|were|has|have)(?:\s+not)?(?:\s+being|\s+been)?)\s+([a-z]+(?:ing|ed|en)|set|laid|hung|built|put|shut|read|sold|worn|held|drawn|shown|grown|cut|hit|run|left|made|done|kept|paid|sent|spent|spread|stuck|swept|taught|torn|won|seated|parked|lined|arranged|displayed|stacked|mounted|placed|located)\b(.*)$/i);
            if (m && m[1].trim().split(/\s+/).length <= 7) {
                return [
                    { type: "blank", answer: m[1].trim() },
                    { type: "text", value: m[2].trim() },
                    { type: "blank", answer: m[3].trim() },
                    { type: "text", value: m[4] || "", glueLeft: /^[.,?!;:]/.test(m[4] || "") },
                ];
            }
            // Case 4: Pure copula (e.g. "Her reflection is in the mirror.") -> keep "is", blank Subject
            m = s.match(/^(.+?)\s+(is|are|was|were)\s+(.+)$/i);
            if (m && m[1].trim().split(/\s+/).length <= 6) {
                return [
                    { type: "blank", answer: m[1].trim() },
                    { type: "text", value: m[2] + " " + m[3] },
                ];
            }
            // Case 5: Simple verb without auxiliary
            m = s.match(/^((?:The|A|An|Some|Several|Many|Both|Two|Three|People|Workers|Passengers|Customers|They|He|She|It)(?:\s+[a-z]+){0,3})\s+([a-z]+)\b(.*)$/i);
            if (m) {
                return [
                    { type: "blank", answer: m[1].trim() },
                    { type: "blank", answer: m[2].trim() },
                    { type: "text", value: m[3] || "", glueLeft: /^[.,?!;:]/.test(m[3] || "") },
                ];
            }
            return null;
        }

        function normSV(str) {
            return (str || "")
                .toLowerCase()
                .replace(/[\u2018\u2019]/g, "'")
                .replace(/[^a-z0-9\s]/g, " ")
                .replace(/\s+/g, " ")
                .trim();
        }

        let activeSubTab = 'dictation';
        let currentIndex = 0;
        let playbackRate = 1.0;
        let isAudioPlaying = false;
        let audioElement = new Audio();
        audioElement.playbackRate = playbackRate;
        let ttsAnimInterval = null;

        function formatTime(seconds) {
            if (isNaN(seconds) || seconds < 0) return "0:00";
            const m = Math.floor(seconds / 60);
            const s = Math.floor(seconds % 60);
            return `${m}:${s < 10 ? '0' : ''}${s}`;
        }

        function stopAllPlayback() {
            audioElement.pause();
            if ('speechSynthesis' in window) window.speechSynthesis.cancel();
            if (ttsAnimInterval) {
                clearInterval(ttsAnimInterval);
                ttsAnimInterval = null;
            }
            isAudioPlaying = false;
            updatePlayBtnUi(false);
        }

        function estimateTtsDuration(text, rate) {
            const words = cleanSentenceForSpeech(text).split(/\s+/).filter(Boolean).length;
            return Math.max(1.5, Math.min(8, (words * 0.42) / (rate || 1.0)));
        }

        function playCurrentSentence() {
            const item = items[currentIndex];
            if (!item) return;
            stopAllPlayback();

            if (item.singleAudio && item.audio && !item.useTTS) {
                const fullSrc = resolveAudioUrl(item.audio);
                if (audioElement.src !== fullSrc && !audioElement.src.endsWith(fullSrc)) {
                    audioElement.src = fullSrc;
                }
                audioElement.currentTime = 0;
                audioElement.playbackRate = playbackRate;
                audioElement.play().then(() => {
                    isAudioPlaying = true;
                    updatePlayBtnUi(true);
                }).catch(() => {
                    playCurrentViaTTS(item);
                });
            } else {
                playCurrentViaTTS(item);
            }
        }

        function playCurrentViaTTS(item) {
            const estDur = estimateTtsDuration(item.sentence, playbackRate);
            const scrubber = container.querySelector("#dict-scrubber");
            const timeDisplay = container.querySelector("#dict-time-display");
            let elapsed = 0;
            if (timeDisplay) timeDisplay.textContent = `0:00 / ${formatTime(estDur)}`;
            if (scrubber) scrubber.value = 0;

            speakSingleSentence(item.sentence, playbackRate, () => {
                isAudioPlaying = true;
                updatePlayBtnUi(true);
                if (ttsAnimInterval) clearInterval(ttsAnimInterval);
                ttsAnimInterval = setInterval(() => {
                    elapsed += 0.1;
                    const sEl = container.querySelector("#dict-scrubber");
                    const tEl = container.querySelector("#dict-time-display");
                    if (sEl) sEl.value = Math.min(98, (elapsed / estDur) * 100);
                    if (tEl) tEl.textContent = `${formatTime(Math.min(estDur, elapsed))} / ${formatTime(estDur)}`;
                }, 100);
            }, () => {
                if (ttsAnimInterval) {
                    clearInterval(ttsAnimInterval);
                    ttsAnimInterval = null;
                }
                isAudioPlaying = false;
                updatePlayBtnUi(false);
                const sEl = container.querySelector("#dict-scrubber");
                const tEl = container.querySelector("#dict-time-display");
                if (sEl) sEl.value = 0;
                if (tEl) tEl.textContent = `0:00 / ${formatTime(estDur)}`;
            });
        }

        function loadAudio(idx, autoPlay = false) {
            const item = items[idx];
            if (!item) return;
            stopAllPlayback();
            if (item.singleAudio && item.audio && !item.useTTS) {
                const fullSrc = resolveAudioUrl(item.audio);
                audioElement.src = fullSrc;
                audioElement.playbackRate = playbackRate;
                audioElement.currentTime = 0;
            } else {
                audioElement.removeAttribute("src");
                const estDur = estimateTtsDuration(item.sentence, playbackRate);
                const timeDisplay = container.querySelector("#dict-time-display");
                if (timeDisplay) timeDisplay.textContent = `0:00 / ${formatTime(estDur)}`;
            }
            if (autoPlay) {
                playCurrentSentence();
            }
        }

        function updatePlayBtnUi(playing) {
            const playBtn = container.querySelector("#dict-audio-play");
            if (playBtn) {
                playBtn.innerHTML = playing ? 
                    `<svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor"><rect x="6" y="4" width="4" height="16"/><rect x="14" y="4" width="4" height="16"/></svg>` :
                    `<svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor"><polygon points="6 4 20 12 6 20 6 4"/></svg>`;
            }
        }

        function render() {
            const completedCount = Object.keys(results).filter(k => results[k] && (results[k].checked || results[k].skipped)).length;
            const currentItem = items[currentIndex];
            const currResult = results[currentIndex];
            const cleanDisplaySentence = cleanSentenceForSpeech(currentItem.sentence);

            let contentHtml = '';
            if (activeSubTab === 'dictation') {
                contentHtml = `
                    <div class="dictation-card">
                        <div class="dictation-card-header">
                            <div class="dictation-nav-controls">
                                <button class="dictation-arrow-btn" id="dict-prev-btn" title="Câu trước" ${currentIndex === 0 ? 'disabled' : ''}>
                                    <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.5"><path d="m15 18-6-6 6-6"/></svg>
                                </button>
                                <span class="dictation-counter-text">
                                    <select id="dict-select-idx" class="dictation-select-dropdown">
                                        ${items.map((it, i) => `<option value="${i}" ${i === currentIndex ? 'selected' : ''}>Câu ${i + 1}${it.source ? ' (' + it.source + ')' : ''}</option>`).join('')}
                                    </select>
                                    / ${items.length}
                                </span>
                                <button class="dictation-arrow-btn" id="dict-next-btn" title="Câu tiếp theo" ${currentIndex === items.length - 1 ? 'disabled' : ''}>
                                    <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="m9 18 6-6-6-6"/></svg>
                                </button>
                            </div>
                            <div class="dictation-header-right">
                                <span class="dictation-badge-progress">${completedCount}/${items.length} đã làm</span>
                            </div>
                        </div>

                        <!-- Audio Player -->
                        <div class="dictation-audio-player">
                            <button class="dict-play-btn" id="dict-audio-play" title="Phát / Dừng">
                                <svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor"><polygon points="6 4 20 12 6 20 6 4"/></svg>
                            </button>
                            <span class="dict-time-display" id="dict-time-display">0:00 / ${formatTime(estimateTtsDuration(cleanDisplaySentence, playbackRate))}</span>
                            <input type="range" class="dict-scrubber" id="dict-scrubber" min="0" max="100" value="0" step="0.1">
                            <div class="dict-player-controls-right">
                                <button class="dict-ctrl-btn" id="dict-replay-btn" title="Nghe lại câu này (Alt+R)">
                                    <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2"><path d="M1 4v6h6"/><path d="M3.51 15a9 9 0 1 0 2.13-9.36L1 10"/></svg>
                                    <span>Nghe lại</span>
                                </button>
                                <select id="dict-speed-select" class="dict-speed-select" title="Tốc độ đọc">
                                    <option value="0.75" ${playbackRate === 0.75 ? 'selected' : ''}>0.75x</option>
                                    <option value="0.85" ${playbackRate === 0.85 ? 'selected' : ''}>0.85x</option>
                                    <option value="1" ${playbackRate === 1 ? 'selected' : ''}>1x</option>
                                    <option value="1.25" ${playbackRate === 1.25 ? 'selected' : ''}>1.25x</option>
                                </select>
                            </div>
                        </div>

                        <!-- Hint -->
                        <div class="dictation-hint-row">
                            <span style="font-size: 1.15rem;">💡</span> <strong style="color: #334155; margin-right: 4px;">Gợi ý:</strong>
                            <span class="dictation-hint-pill">${currentItem.hint || (cleanDisplaySentence ? cleanDisplaySentence.split(' ').slice(0, 2).join(' ') : '')}</span>
                            ${currentItem.source ? `<span style="margin-left: auto; font-size: 0.82rem; font-weight: 700; color: #64748b; background: #f1f5f9; padding: 3px 10px; border-radius: 999px;">📌 ${currentItem.source}</span>` : ''}
                        </div>

                        <!-- Textarea -->
                        <div class="dictation-input-wrapper">
                            <textarea id="dict-input-text" class="dictation-textarea" placeholder="Nhập câu bạn nghe được...">${currResult ? (currResult.userInput || '') : ''}</textarea>
                            <div class="dictation-input-footer">
                                <span class="dictation-key-hint">Nhấn <kbd>Enter</kbd> để kiểm tra &bull; <kbd>Alt + R</kbd> nghe lại</span>
                            </div>
                        </div>

                        <!-- Actions -->
                        <div class="dictation-actions-row">
                            ${!currResult || (!currResult.checked && !currResult.skipped) ? `
                                <button class="dict-btn-primary" id="dict-check-btn">Kiểm tra</button>
                                <button class="dict-btn-secondary" id="dict-skip-btn">Bỏ qua</button>
                            ` : `
                                <button class="dict-btn-primary" id="dict-next-question-btn">Tiếp tục câu tiếp (Enter) &rarr;</button>
                                <button class="dict-btn-secondary" id="dict-retry-btn">Làm lại câu này</button>
                            `}
                        </div>

                        <!-- Result Box -->
                        ${currResult && (currResult.checked || currResult.skipped) ? `
                            <div class="dictation-result-box ${currResult.skipped ? 'skipped' : (currResult.accuracy === 100 ? 'perfect' : 'good')}">
                                <div class="dictation-result-header">
                                    ${currResult.skipped ? `
                                        <span class="dict-status-pill skipped">Đã bỏ qua ⏭️</span>
                                    ` : `
                                        <span class="dict-status-pill ${currResult.accuracy >= 80 ? 'correct' : 'partial'}">
                                            ${currResult.accuracy}% Chính xác ${currResult.accuracy === 100 ? '🎉 Hoàn hảo!' : '🎯'}
                                        </span>
                                    `}
                                </div>
                                
                                ${currResult.checked ? `
                                    <div class="dict-diff-display">
                                        <div style="font-size: 0.95rem; font-weight: 700; color: #475569; margin-bottom: 4px;">Nội dung bạn gõ:</div>
                                        <div class="dict-diff-words">${renderDiffHtml(currResult.diff)}</div>
                                    </div>
                                ` : ''}

                                <div class="dict-correct-sentence-row">
                                    <div style="font-size: 0.95rem; font-weight: 700; color: #475569; margin-bottom: 4px;">Câu chính xác:</div>
                                    <div class="dict-correct-sentence">
                                        <button class="dict-inline-audio-btn" id="dict-result-audio-btn" title="Nghe câu này">🔊</button>
                                        <span>${cleanDisplaySentence}</span>
                                    </div>
                                </div>

                                ${currentItem.vi ? `
                                    <div class="dict-translation-row">
                                        <strong style="color: #334155;">Dịch nghĩa:</strong>
                                        <span class="dict-translation-text">${currentItem.vi}</span>
                                    </div>
                                ` : ''}
                            </div>
                        ` : ''}
                    </div>
                `;
            } else if (activeSubTab === 'sv' && isP1SV) {
                const svRes = svResults[currentIndex];
                const svCompletedCount = Object.values(svResults).filter(r => r && (r.checked || r.skipped)).length;
                const svCorrectCount = Object.values(svResults).filter(r => r && r.allCorrect).length;
                const svSegs = buildP1Blanks(cleanDisplaySentence);
                const svChecked = svRes && (svRes.checked || svRes.skipped);
                const escAttr = (v) => String(v || "").replace(/"/g, "&quot;");
                let bi = 0;
                const svSentenceHtml = svSegs ? svSegs.map((seg) => {
                    if (seg.type === "blank") {
                        const myIdx = bi++;
                        const stCls = svRes && svRes.checked ? (svRes.okArr && svRes.okArr[myIdx] ? 'is-ok' : 'is-bad') : '';
                        const w = Math.max(84, Math.min(250, seg.answer.length * 12 + 18));
                        const val = svRes && svRes.vals ? escAttr(svRes.vals[myIdx]) : '';
                        return `<input type="text" class="dict-sv-input ${stCls}" data-blank-idx="${myIdx}" style="width: ${w}px;" aria-label="Chỗ trống ${myIdx + 1}" autocomplete="off" spellcheck="false" value="${val}">`;
                    }
                    if (!seg.value) return "";
                    return `<span class="dict-sv-rest${seg.glueLeft ? ' glue-left' : ''}">${seg.value}</span>`;
                }).join("") : `<span class="dict-sv-rest">${cleanDisplaySentence}</span>`;
                const svAnswerHtml = svSegs ? svSegs.map((seg) => {
                    if (seg.type === "blank") return `<mark class="dict-sv-mark">${seg.answer}</mark>`;
                    if (!seg.value) return "";
                    return `${seg.glueLeft ? '' : ' '}${seg.value}`;
                }).join("").trim() : cleanDisplaySentence;

                contentHtml = `
                    <div class="dictation-card">
                        <div class="dictation-card-header">
                            <div class="dictation-nav-controls">
                                <button class="dictation-arrow-btn" id="sv-prev-btn" title="Câu trước" ${currentIndex === 0 ? 'disabled' : ''}>
                                    <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.5"><path d="m15 18-6-6 6-6"/></svg>
                                </button>
                                <span class="dictation-counter-text">
                                    <select id="sv-select-idx" class="dictation-select-dropdown">
                                        ${items.map((it, i) => `<option value="${i}" ${i === currentIndex ? 'selected' : ''}>Câu ${i + 1}${it.source ? ' (' + it.source + ')' : ''}</option>`).join('')}
                                    </select>
                                    / ${items.length}
                                </span>
                                <button class="dictation-arrow-btn" id="sv-next-btn" title="Câu tiếp theo" ${currentIndex === items.length - 1 ? 'disabled' : ''}>
                                    <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="m9 18 6-6-6-6"/></svg>
                                </button>
                            </div>
                            <div class="dictation-header-right">
                                <span class="dictation-badge-progress">${svCompletedCount}/${items.length} đã làm &bull; ${svCorrectCount} đúng</span>
                            </div>
                        </div>

                        <div class="dictation-audio-player">
                            <button class="dict-play-btn" id="dict-audio-play" title="Phát / Tạm dừng (Alt+R)">
                                <svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor"><polygon points="6 4 20 12 6 20 6 4"/></svg>
                            </button>
                            <span id="dict-time-display" class="dict-time-display">0:00 / 0:00</span>
                            <input type="range" id="dict-scrubber" class="dict-scrubber" min="0" max="100" value="0" step="0.1">
                            <div class="dict-player-controls-right">
                                <button class="dict-ctrl-btn" id="dict-replay-btn" title="Nghe lại câu này (Alt+R)">
                                    <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2"><path d="M1 4v6h6"/><path d="M3.51 15a9 9 0 1 0 2.13-9.36L1 10"/></svg>
                                    <span>Nghe lại</span>
                                </button>
                                <select id="dict-speed-select" class="dict-speed-select" title="Tốc độ đọc">
                                    <option value="0.75" ${playbackRate === 0.75 ? 'selected' : ''}>0.75x</option>
                                    <option value="0.85" ${playbackRate === 0.85 ? 'selected' : ''}>0.85x</option>
                                    <option value="1" ${playbackRate === 1 ? 'selected' : ''}>1x</option>
                                    <option value="1.25" ${playbackRate === 1.25 ? 'selected' : ''}>1.25x</option>
                                </select>
                            </div>
                        </div>

                        <div class="dict-sv-prompt">
                            <div class="dict-sv-label">Nghe và điền vào chỗ trống</div>
                            <div class="dict-sv-line">${svSentenceHtml}</div>
                            <div class="dict-sv-hint"><kbd>Enter</kbd> chuyển ô / kiểm tra &nbsp;&middot;&nbsp; <kbd>Alt + R</kbd> nghe lại</div>
                        </div>

                        <div class="dictation-actions-row">
                            ${!svChecked ? `
                                <button class="dict-btn-primary" id="sv-check-btn">Kiểm tra</button>
                                <button class="dict-btn-secondary" id="sv-skip-btn">Bỏ qua</button>
                            ` : `
                                <button class="dict-btn-primary" id="sv-next-q-btn">Tiếp tục câu tiếp (Enter) &rarr;</button>
                                <button class="dict-btn-secondary" id="sv-retry-btn">Làm lại câu này</button>
                            `}
                        </div>

                        ${svChecked ? `
                            <div class="dictation-result-box ${svRes.skipped ? 'skipped' : (svRes.allCorrect ? 'perfect' : 'good')}">
                                <div class="dictation-result-header">
                                    ${svRes.skipped ? `
                                        <span class="dict-status-pill skipped">Đã bỏ qua ⏭️</span>
                                    ` : `
                                        <span class="dict-status-pill ${svRes.allCorrect ? 'correct' : 'partial'}">
                                            ${svRes.allCorrect ? 'Chính xác hoàn toàn! 🎉' : 'Chưa đúng hết — xem đáp án bên dưới'}
                                        </span>
                                    `}
                                </div>
                                <div class="dict-correct-sentence-row">
                                    <div style="font-size: 0.88rem; font-weight: 700; color: var(--text-muted); margin-bottom: 6px; text-transform: uppercase; letter-spacing: 0.04em;">Đáp án</div>
                                    <div class="dict-correct-sentence">
                                        <button class="dict-inline-audio-btn" id="dict-result-audio-btn" title="Nghe câu này">🔊</button>
                                        <span>${svAnswerHtml}</span>
                                    </div>
                                </div>
                                ${currentItem.vi ? `
                                    <div class="dict-translation-row">
                                        <strong>Dịch nghĩa:</strong>
                                        <span class="dict-translation-text">${currentItem.vi}</span>
                                    </div>
                                ` : ''}
                            </div>
                        ` : ''}
                    </div>
                `;
            } else {
                contentHtml = `
                    <div class="dictation-transcript-card">
                        <div class="dictation-transcript-header">
                            <div>
                                <h4 style="font-size: 1.18rem; font-weight: 800; margin: 0 0 4px; color: #0f172a;">Toàn bộ câu &bull; ${items.length} câu</h4>
                                <span style="font-size: 0.9rem; color: #64748b;">Nghe từng câu rời (không đọc A, B, C, D) và chọn câu bất kỳ để luyện chép chính tả</span>
                            </div>
                            <span class="dictation-badge-progress">${completedCount}/${items.length} đã làm</span>
                        </div>
                        <div class="dictation-transcript-list">
                            ${items.map((it, idx) => {
                                const res = results[idx];
                                const cleanItSentence = cleanSentenceForSpeech(it.sentence);
                                const statusBadge = res && res.checked ? 
                                    (res.accuracy === 100 ? '<span class="dict-tag-pill green">✅ 100%</span>' : `<span class="dict-tag-pill blue">🎯 ${res.accuracy}%</span>`) : 
                                    (res && res.skipped ? '<span class="dict-tag-pill amber">⏭️ Bỏ qua</span>' : '<span class="dict-tag-pill gray">⚪ Chưa làm</span>');
                                return `
                                    <div class="dict-transcript-item ${idx === currentIndex ? 'current' : ''}">
                                        <div class="dict-transcript-col-num">
                                            <span class="dict-num-badge">#${idx + 1}</span>
                                            <button class="dict-item-play-btn" data-item-idx="${idx}" title="Nghe câu ${idx + 1}">
                                                <svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor"><polygon points="6 4 20 12 6 20 6 4"/></svg>
                                            </button>
                                        </div>
                                        <div class="dict-transcript-col-content">
                                            <div class="dict-transcript-en">${cleanItSentence}</div>
                                            ${it.vi ? `<div class="dict-transcript-vi">${it.vi}</div>` : ''}
                                            ${it.source ? `<div style="font-size: 0.78rem; color: #94a3b8; margin-top: 3px;">📌 ${it.source}</div>` : ''}
                                        </div>
                                        <div class="dict-transcript-col-action">
                                            ${statusBadge}
                                            <button class="dict-jump-btn" data-jump-idx="${idx}" title="Luyện câu này">✍️ Luyện câu này</button>
                                        </div>
                                    </div>
                                `;
                            }).join('')}
                        </div>
                    </div>
                `;
            }

            container.innerHTML = `
                <div class="dictation-wrapper">
                    <div class="dictation-subtabs">
                        <button class="dictation-subtab-btn ${activeSubTab === 'dictation' ? 'active' : ''}" data-subtab="dictation">Chép chính tả</button>
                        ${isP1SV ? `<button class="dictation-subtab-btn ${activeSubTab === 'sv' ? 'active' : ''}" data-subtab="sv">Điền chỗ trống</button>` : ''}
                        <button class="dictation-subtab-btn ${activeSubTab === 'transcript' ? 'active' : ''}" data-subtab="transcript">Toàn bộ câu (${items.length} câu)</button>
                    </div>
                    <div id="dictation-subview-content">
                        ${contentHtml}
                    </div>
                </div>
            `;

            attachEvents();
        }

        function attachEvents() {
            // Subtab clicks
            container.querySelectorAll(".dictation-subtab-btn").forEach(btn => {
                btn.addEventListener("click", () => {
                    const tab = btn.getAttribute("data-subtab");
                    if (tab !== activeSubTab) {
                        stopAllPlayback();
                        activeSubTab = tab;
                        render();
                    }
                });
            });

            if (activeSubTab === 'dictation') {
                const textarea = container.querySelector("#dict-input-text");
                const checkBtn = container.querySelector("#dict-check-btn");
                const skipBtn = container.querySelector("#dict-skip-btn");
                const nextBtn = container.querySelector("#dict-next-question-btn");
                const retryBtn = container.querySelector("#dict-retry-btn");
                const prevBtn = container.querySelector("#dict-prev-btn");
                const nextArrowBtn = container.querySelector("#dict-next-btn");
                const selectIdx = container.querySelector("#dict-select-idx");
                const playBtn = container.querySelector("#dict-audio-play");
                const replayBtn = container.querySelector("#dict-replay-btn");
                const speedSelect = container.querySelector("#dict-speed-select");
                const scrubber = container.querySelector("#dict-scrubber");
                const timeDisplay = container.querySelector("#dict-time-display");
                const resultAudioBtn = container.querySelector("#dict-result-audio-btn");

                // Focus textarea if not checked
                const currResult = results[currentIndex];
                if (textarea && (!currResult || (!currResult.checked && !currResult.skipped))) {
                    textarea.focus();
                }

                if (playBtn) {
                    playBtn.addEventListener("click", () => {
                        if (isAudioPlaying) {
                            stopAllPlayback();
                        } else {
                            playCurrentSentence();
                        }
                    });
                }

                if (replayBtn) {
                    replayBtn.addEventListener("click", () => {
                        playCurrentSentence();
                    });
                }

                if (resultAudioBtn) {
                    resultAudioBtn.addEventListener("click", () => {
                        window.playDictationAudio(items[currentIndex], playbackRate);
                    });
                }

                if (speedSelect) {
                    speedSelect.addEventListener("change", (e) => {
                        playbackRate = parseFloat(e.target.value);
                        audioElement.playbackRate = playbackRate;
                    });
                }

                if (scrubber) {
                    scrubber.addEventListener("input", (e) => {
                        const item = items[currentIndex];
                        if (item && item.singleAudio && item.audio && !item.useTTS && audioElement.duration) {
                            audioElement.currentTime = (parseFloat(e.target.value) / 100) * audioElement.duration;
                        }
                    });
                }

                audioElement.ontimeupdate = () => {
                    if (audioElement.duration && scrubber && timeDisplay) {
                        const pct = (audioElement.currentTime / audioElement.duration) * 100;
                        scrubber.value = pct;
                        timeDisplay.textContent = `${formatTime(audioElement.currentTime)} / ${formatTime(audioElement.duration)}`;
                    }
                };

                audioElement.onloadedmetadata = () => {
                    if (timeDisplay && audioElement.duration) {
                        timeDisplay.textContent = `${formatTime(audioElement.currentTime)} / ${formatTime(audioElement.duration)}`;
                    }
                };

                audioElement.onended = () => {
                    isAudioPlaying = false;
                    updatePlayBtnUi(false);
                    if (scrubber) scrubber.value = 0;
                };

                // Check button logic
                function doCheck() {
                    const text = textarea ? textarea.value.trim() : '';
                    if (!text) {
                        alert("Vui lòng gõ những gì bạn nghe được vào ô bên dưới!");
                        if (textarea) textarea.focus();
                        return;
                    }
                    const targetText = cleanSentenceForSpeech(items[currentIndex].sentence);
                    const diffRes = computeWordDiff(text, targetText);
                    const isPerfect = diffRes.accuracy === 100 && !diffRes.diff.some(d => d.type !== 'correct');
                    if (window.SoundEffects) {
                        if (isPerfect) {
                            window.SoundEffects.playCorrect();
                        } else {
                            window.SoundEffects.playWrong();
                        }
                    }
                    results[currentIndex] = {
                        checked: true,
                        skipped: false,
                        userInput: text,
                        diff: diffRes.diff,
                        accuracy: diffRes.accuracy
                    };
                    render();
                }

                if (checkBtn) checkBtn.addEventListener("click", doCheck);

                // Skip button logic
                if (skipBtn) {
                    skipBtn.addEventListener("click", () => {
                        if (window.SoundEffects) {
                            window.SoundEffects.playWrong();
                        }
                        results[currentIndex] = {
                            checked: false,
                            skipped: true,
                            userInput: textarea ? textarea.value : ''
                        };
                        render();
                    });
                }

                // Next question logic
                function doNext() {
                    if (currentIndex < items.length - 1) {
                        currentIndex++;
                        render();
                        loadAudio(currentIndex, true);
                    } else {
                        alert("Chúc mừng! Bạn đã hoàn thành toàn bộ bài nghe chép chính tả này! 🎉");
                    }
                }

                if (nextBtn) nextBtn.addEventListener("click", doNext);

                if (retryBtn) {
                    retryBtn.addEventListener("click", () => {
                        delete results[currentIndex];
                        render();
                        loadAudio(currentIndex, true);
                    });
                }

                if (prevBtn) {
                    prevBtn.addEventListener("click", () => {
                        if (currentIndex > 0) {
                            currentIndex--;
                            render();
                            loadAudio(currentIndex, true);
                        }
                    });
                }

                if (nextArrowBtn) {
                    nextArrowBtn.addEventListener("click", () => {
                        if (currentIndex < items.length - 1) {
                            currentIndex++;
                            render();
                            loadAudio(currentIndex, true);
                        }
                    });
                }

                if (selectIdx) {
                    selectIdx.addEventListener("change", (e) => {
                        currentIndex = parseInt(e.target.value, 10);
                        render();
                        loadAudio(currentIndex, true);
                    });
                }

                // Keyboard handler on textarea
                if (textarea) {
                    textarea.addEventListener("keydown", (e) => {
                        if (e.key === "Enter" && !e.shiftKey) {
                            e.preventDefault();
                            const res = results[currentIndex];
                            if (!res || (!res.checked && !res.skipped)) {
                                doCheck();
                            } else {
                                doNext();
                            }
                        } else if (e.key === "r" && e.altKey) {
                            e.preventDefault();
                            if (replayBtn) replayBtn.click();
                        }
                    });
                }
            } else if (activeSubTab === 'sv' && isP1SV) {
                const inputs = Array.from(container.querySelectorAll(".dict-sv-input"));
                const svCheckBtn = container.querySelector("#sv-check-btn");
                const svSkipBtn = container.querySelector("#sv-skip-btn");
                const svNextQBtn = container.querySelector("#sv-next-q-btn");
                const svRetryBtn = container.querySelector("#sv-retry-btn");
                const svPrevBtn = container.querySelector("#sv-prev-btn");
                const svNextBtn = container.querySelector("#sv-next-btn");
                const svSelectIdx = container.querySelector("#sv-select-idx");
                const playBtn = container.querySelector("#dict-audio-play");
                const replayBtn = container.querySelector("#dict-replay-btn");
                const speedSelect = container.querySelector("#dict-speed-select");
                const scrubber = container.querySelector("#dict-scrubber");
                const resultAudioBtn = container.querySelector("#dict-result-audio-btn");
                const svSegs = buildP1Blanks(cleanSentenceForSpeech(items[currentIndex].sentence));
                const svBlanks = svSegs ? svSegs.filter(x => x.type === "blank") : [];

                const doSvCheck = () => {
                    if (!svBlanks.length) return;
                    const vals = inputs.map(inp => inp.value.trim());
                    if (vals.every(v => !v)) {
                        if (inputs[0]) inputs[0].focus();
                        return;
                    }
                    const okArr = svBlanks.map((b, i) => normSV(vals[i]) === normSV(b.answer));
                    const allCorrect = okArr.every(Boolean);
                    svResults[currentIndex] = { checked: true, skipped: false, vals, okArr, allCorrect };
                    render();
                };
                const doSvNext = () => {
                    if (currentIndex < items.length - 1) {
                        stopAllPlayback();
                        currentIndex++;
                        render();
                        loadAudio(currentIndex, true);
                    }
                };

                if (playBtn) playBtn.addEventListener("click", () => {
                    if (isAudioPlaying) stopAllPlayback(); else playCurrentSentence();
                });
                if (replayBtn) replayBtn.addEventListener("click", () => { stopAllPlayback(); playCurrentSentence(); });
                if (resultAudioBtn) resultAudioBtn.addEventListener("click", () => { stopAllPlayback(); playCurrentSentence(); });
                if (speedSelect) speedSelect.addEventListener("change", (e) => {
                    playbackRate = parseFloat(e.target.value) || 1.0;
                    audioElement.playbackRate = playbackRate;
                });
                if (scrubber) scrubber.addEventListener("input", () => {
                    if (audioElement && audioElement.duration) {
                        audioElement.currentTime = (parseFloat(scrubber.value) / 100) * audioElement.duration;
                    }
                });
                if (svCheckBtn) svCheckBtn.addEventListener("click", doSvCheck);
                if (svSkipBtn) svSkipBtn.addEventListener("click", () => {
                    svResults[currentIndex] = { checked: false, skipped: true, vals: inputs.map(x => x.value), okArr: [], allCorrect: false };
                    render();
                });
                if (svNextQBtn) svNextQBtn.addEventListener("click", doSvNext);
                if (svRetryBtn) svRetryBtn.addEventListener("click", () => {
                    delete svResults[currentIndex];
                    render();
                });
                if (svPrevBtn) svPrevBtn.addEventListener("click", () => {
                    if (currentIndex > 0) { stopAllPlayback(); currentIndex--; render(); loadAudio(currentIndex, true); }
                });
                if (svNextBtn) svNextBtn.addEventListener("click", doSvNext);
                if (svSelectIdx) svSelectIdx.addEventListener("change", (e) => {
                    stopAllPlayback();
                    currentIndex = parseInt(e.target.value, 10);
                    render();
                    loadAudio(currentIndex, true);
                });

                const currSv = svResults[currentIndex];
                if (inputs[0] && (!currSv || (!currSv.checked && !currSv.skipped))) inputs[0].focus();

                inputs.forEach((inp, idx) => {
                    inp.addEventListener("keydown", (e) => {
                        if (e.key === "r" && e.altKey) {
                            e.preventDefault();
                            if (replayBtn) replayBtn.click();
                            return;
                        }
                        if (e.key === "Enter") {
                            e.preventDefault();
                            const res = svResults[currentIndex];
                            if (res && (res.checked || res.skipped)) {
                                doSvNext();
                            } else if (idx < inputs.length - 1) {
                                inputs[idx + 1].focus();
                            } else {
                                doSvCheck();
                            }
                        }
                    });
                });
            } else {
                // Transcript view events
                container.querySelectorAll(".dict-item-play-btn").forEach(btn => {
                    btn.addEventListener("click", () => {
                        const idx = parseInt(btn.getAttribute("data-item-idx"), 10);
                        if (!isNaN(idx) && items[idx]) {
                            window.playDictationAudio(items[idx], playbackRate);
                        }
                    });
                });

                container.querySelectorAll(".dict-jump-btn").forEach(btn => {
                    btn.addEventListener("click", () => {
                        const idx = parseInt(btn.getAttribute("data-jump-idx"), 10);
                        if (!isNaN(idx)) {
                            currentIndex = idx;
                            activeSubTab = 'dictation';
                            render();
                            loadAudio(currentIndex, true);
                        }
                    });
                });
            }
        }

        // Initialize audio & render
        loadAudio(currentIndex, false);
        render();
    }

    window.renderDictationP1 = function(container, sectionId) {
        const activeSec = sectionId || state.part01ActiveSection || 'dang_01';
        let items = [];
        if (window.part01DictationData && window.part01DictationData[activeSec]) {
            items = window.part01DictationData[activeSec];
        }
        renderDictationUI(container, items, { part: 1, sectionId: activeSec });
    };

    window.renderDictationP2 = function(section) {
        if (!dictationContentAreaP2) return;
        const secId = section ? section.id : (state.part02ActiveSection || 'info_who');
        
        // Priority: Use pre-sliced human audio dataset from part02_dictation_data.js
        if (window.part02DictationData && window.part02DictationData[secId] && window.part02DictationData[secId].length > 0) {
            renderDictationUI(dictationContentAreaP2, window.part02DictationData[secId], { part: 2, sectionId: secId });
            return;
        }

        const secObj = section || (state.part02Data ? state.part02Data.find(s => s.id === secId) : null);
        let items = [];

        function pushQuestionAndChoices(qText, qVi, choicesObj, choicesViObj, labelPrefix) {
            const cleanQ = cleanSentenceForSpeech(qText);
            const cleanQVi = (qVi || "").replace(/<[^>]+>/g, "").trim();
            if (cleanQ && cleanQ.length > 2) {
                items.push({
                    id: items.length + 1,
                    useTTS: true,
                    singleAudio: false,
                    sentence: cleanQ,
                    vi: cleanQVi,
                    hint: cleanQ.split(" ").slice(0, 2).join(" "),
                    source: `${labelPrefix} - Câu hỏi`
                });
            }
            if (choicesObj && typeof choicesObj === 'object') {
                ['A', 'B', 'C', 'D'].forEach(k => {
                    if (choicesObj[k]) {
                        const cEn = cleanSentenceForSpeech(choicesObj[k]);
                        const cVi = choicesViObj && choicesViObj[k] ? (choicesViObj[k] || "").replace(/<[^>]+>/g, "").trim() : "";
                        if (cEn && cEn.length > 1) {
                            items.push({
                                id: items.length + 1,
                                useTTS: true,
                                singleAudio: false,
                                sentence: cEn,
                                vi: cVi,
                                hint: cEn.split(" ").slice(0, 2).join(" "),
                                source: `${labelPrefix} - Đáp án ${k}`
                            });
                        }
                    }
                });
            }
        }

        // 1. If test in part02PracticeData (test_01 .. test_10)
        if (window.part02PracticeData) {
            const test = window.part02PracticeData.find(t => t.id === secId);
            if (test && test.questions) {
                test.questions.forEach((q, idx) => {
                    pushQuestionAndChoices(
                        q.question || q.transcript || "",
                        q.vietnamese_question || q.translation || "",
                        q.choices,
                        q.vietnamese_choices,
                        `Câu ${q.number || (idx + 1)}`
                    );
                });
            }
        }

        // 2. If concept section in part02Data (info_who, info_where, etc.)
        if (secObj) {
            // Check secObj.items where type === 'example'
            if (Array.isArray(secObj.items)) {
                let exIdx = 0;
                secObj.items.forEach(it => {
                    if (it.type === 'example') {
                        exIdx++;
                        const trans = (window.part02ExamplesTranslations && it.slide_index) ? window.part02ExamplesTranslations[it.slide_index] : null;
                        const qVi = it.q_vi || it.vietnamese_question || (trans ? trans.q_vi : "");
                        const cVi = it.choices_vi || it.vietnamese_choices || (trans ? trans.choices_vi : null);
                        pushQuestionAndChoices(it.question, qVi, it.choices, cVi, `Ví dụ ${exIdx}`);
                    }
                });
            }
            // Check secObj.examples
            if (Array.isArray(secObj.examples)) {
                secObj.examples.forEach((ex, i) => {
                    pushQuestionAndChoices(
                        ex.question || ex.text || "",
                        ex.vietnamese_question || ex.q_vi || "",
                        ex.choices,
                        ex.vietnamese_choices || ex.choices_vi,
                        `Ví dụ ${i + 1}`
                    );
                });
            }
            // Check secObj.practice
            if (Array.isArray(secObj.practice)) {
                secObj.practice.forEach((pr, i) => {
                    pushQuestionAndChoices(
                        pr.question || pr.text || "",
                        pr.vietnamese_question || pr.q_vi || "",
                        pr.choices,
                        pr.vietnamese_choices || pr.choices_vi,
                        `Luyện tập ${i + 1}`
                    );
                });
            }
        }

        renderDictationUI(dictationContentAreaP2, items, { part: 2, sectionId: secId });
    };

    window.renderDictationP3 = function(section) {
        if (!dictationContentAreaP3) return;
        const secId = section ? section.id : (state.part03ActiveSection || 'overview');

        // 1. Prioritize pre-sliced original-audio dictation data (zero AI/TTS)
        if (window.part03DictationData && Array.isArray(window.part03DictationData[secId]) && window.part03DictationData[secId].length > 0) {
            renderDictationUI(dictationContentAreaP3, window.part03DictationData[secId], { part: 3, sectionId: secId });
            return;
        }

        // 2. Safe fallback if a section has no pre-sliced dictation data yet
        let items = [];
        const sec = section || (state.part03Data ? state.part03Data.find(s => s.id === secId) : null);
        if (sec) {
            const pool = (sec.examples || []).concat(sec.practice || []);
            pool.forEach((item, i) => {
                if (item.transcript) {
                    const rawLines = Array.isArray(item.transcript)
                        ? item.transcript
                        : String(item.transcript).split(/\n|<br\s*\/?>/i);
                    const viLines = Array.isArray(item.vietnamese_transcript) ? item.vietnamese_transcript : [];
                    rawLines.forEach((rawLine, lIdx) => {
                        const line = cleanSentenceForSpeech(rawLine);
                        const viLine = (viLines[lIdx] || "").replace(/^[MW]\d?(?:\s*\([^)]+\))?\s*:\s*/i, "").trim();
                        if (line.length > 3) {
                            items.push({
                                id: items.length + 1,
                                useTTS: true,
                                singleAudio: false,
                                sentence: line,
                                vi: viLine,
                                hint: line.split(" ").slice(0, 2).join(" "),
                                source: `Bài ${i + 1} - Hội thoại lượt ${lIdx + 1}`
                            });
                        }
                    });
                }
            });
        }
        renderDictationUI(dictationContentAreaP3, items, { part: 3, sectionId: secId });
    };

    window.renderDictationP4 = function(section) {
        if (!dictationContentAreaP4) return;
        const secId = section ? section.id : (state.part04ActiveSection || 'overview');
        let items = [];
        const sec = section || (state.part04Data ? state.part04Data.find(s => s.id === secId) : null);
        if (sec) {
            const pool = (sec.examples || []).slice();
            (sec.practice_sets || []).forEach(ps => {
                if (ps.transcript) {
                    const lines = ps.transcript.split(/\n|<br\s*\/?>/i).map(l => cleanSentenceForSpeech(l)).filter(l => l.length > 3);
                    lines.forEach((line, lIdx) => {
                        items.push({
                            id: items.length + 1,
                            useTTS: true,
                            singleAudio: false,
                            sentence: line,
                            vi: "",
                            hint: line.split(" ").slice(0, 2).join(" "),
                            source: `Bài nghe - Câu ${lIdx + 1}`
                        });
                    });
                }
                (ps.questions || []).forEach(q => {
                    pool.push({ ...q, audio: ps.audio });
                });
            });
            pool.forEach((item, i) => {
                const cleanQ = cleanSentenceForSpeech((item.question || "").replace(/^Question\s*\d+[\.\:]?\s*/i, ""));
                const viQ = (item.vietnamese_question || "").replace(/<[^>]+>/g, "").trim();
                if (cleanQ && cleanQ.length > 3) {
                    items.push({
                        id: items.length + 1,
                        useTTS: true,
                        singleAudio: false,
                        sentence: cleanQ,
                        vi: viQ,
                        hint: cleanQ.split(" ").slice(0, 2).join(" "),
                        source: `Câu hỏi ${i + 1}`
                    });
                }
            });
        }
        renderDictationUI(dictationContentAreaP4, items, { part: 4, sectionId: secId });
    };



    function loadSectionP4(id) {
        if (isContentLocked(4, id)) {
            window.showPaywallModal(() => loadSectionP4(id), "Phần 04 hiện đang tạm khoá cho tài khoản của bạn. Vui lòng hoàn thành các bài học hiện tại hoặc liên hệ giáo viên để được mở thêm!");
            return;
            if (false) {
                sessionStorage.setItem("portal_unlocked_v2", "true");
                alert("Mở khóa thành công!");
                initializePart03Sidebar();
    initializePart01Sidebar();
    if (typeof initializePart02Sidebar === 'function') initializePart02Sidebar();
    initializePart04Sidebar(); // Refresh sidebar to remove locks
            } else {
                if (pass !== null) {
                    alert("Mật khẩu không chính xác!");
                }
                // Fallback to active section or overview
                const fallbackId = state.part04ActiveSection && state.part04ActiveSection !== id ? state.part04ActiveSection : "overview";
                document.querySelectorAll(".submenu-item").forEach(item => {
                    if (item.getAttribute("data-id") === fallbackId) {
                        item.classList.add("active");
                    } else {
                        item.classList.remove("active");
                    }
                });
                return;
            }
        }
        
        state.part04ActiveSection = id;
        
        if (state.activeView !== "part4") {
            switchView("part4");
        }
        
        document.querySelectorAll(".submenu-item").forEach(item => {
            if (item.getAttribute("data-id") === id) {
                item.classList.add("active");
            } else {
                item.classList.remove("active");
            }
        });
        
        const isGeneral = id === "overview" || id === "tips";
        const panelSectionsBar = document.getElementById("panel-sections-bar-p4");
        if (panelSectionsBar) {
            panelSectionsBar.style.display = isGeneral ? "none" : "flex";
        }
        
        const section = state.part04Data.find(item => item.id === id);
        if (!section) return;
        
        // Override section title using category tree mapping
        let displayTitle = section.title;
        let parentText = "Lý thuyết chung";
        
        let foundNode = null;
        categoryTree.forEach(node => {
            if (node.type === "item" && node.id === id) {
                foundNode = node;
                parentText = "Tổng quan";
            } else if (node.type === "group") {
                const match = node.items.find(item => item.id === id);
                if (match) {
                    foundNode = match;
                    parentText = node.title;
                }
            }
        });
        
        if (foundNode) {
            displayTitle = foundNode.title;
        } else if (section.type === "topic" || section.type === "test") {
            parentText = "Luyện tập ETS 2024";
            displayTitle = section.title;
        }
        
        breadParentP4.textContent = parentText;
        breadCurrentP4.textContent = displayTitle;
        panelTitleP4.textContent = section.title;
        
        const hasTheory = section.theory && section.theory.length > 0;
        const theoryTabBtn = document.getElementById("sec-btn-theory-p4");
        if (theoryTabBtn) {
            if (hasTheory) {
                theoryTabBtn.classList.remove("hidden");
            } else {
                theoryTabBtn.classList.add("hidden");
            }
        }

        const hasVocabulary = section.vocabulary && section.vocabulary.length > 0;
        const vocabularyTabBtn = document.getElementById("sec-btn-vocabulary");
        if (vocabularyTabBtn) {
            if (hasVocabulary) {
                vocabularyTabBtn.classList.remove("hidden");
            } else {
                vocabularyTabBtn.classList.add("hidden");
            }
        }

        const hasExamples = section.examples && section.examples.length > 0;
        const examplesTabBtn = document.getElementById("sec-btn-examples");
        if (examplesTabBtn) {
            if (hasExamples) {
                examplesTabBtn.classList.remove("hidden");
            } else {
                examplesTabBtn.classList.add("hidden");
            }
        }

        const hasPractice = (section.practice && section.practice.length > 0) || (section.practice_sets && section.practice_sets.length > 0);
        const practiceTabBtn = document.getElementById("sec-btn-practice");
        if (practiceTabBtn) {
            if (hasPractice) {
                practiceTabBtn.classList.remove("hidden");
            } else {
                practiceTabBtn.classList.add("hidden");
            }
        }

        const dictationTabBtnP4 = document.getElementById("sec-btn-dictation-p4");
        if (dictationTabBtnP4) {
            dictationTabBtnP4.classList.remove("hidden");
        }

        // Auto-switch to the first tab that has content
        let targetTab = "theory";
        if (section.theory && section.theory.length > 0) {
            targetTab = "theory";
        } else if (section.vocabulary && section.vocabulary.length > 0) {
            targetTab = "vocabulary";
        } else if (section.examples && section.examples.length > 0) {
            targetTab = "examples";
        } else if ((section.practice && section.practice.length > 0) || (section.practice_sets && section.practice_sets.length > 0)) {
            targetTab = "practice";
        }
        state.part04ActiveTab = targetTab;
        
        renderPanelTabP4(state.part04ActiveTab);
    }
    
    panelTabBtnsP4.forEach(btn => {
        btn.addEventListener("click", () => {
            const sec = btn.getAttribute("data-section");
            state.part04ActiveTab = sec;
            renderPanelTabP4(sec);
        });
    });

    function renderPanelTabP4(tabName) {
        stopAudio();
        
        panelTabsP4.forEach(tab => {
            if (tab.id === `sec-${tabName}-p4`) {
                tab.classList.add("active");
            } else {
                tab.classList.remove("active");
            }
        });
        
        panelTabBtnsP4.forEach(b => {
            if (b.getAttribute("data-section") === tabName) {
                b.classList.add("active");
            } else {
                b.classList.remove("active");
            }
        });
        
        const section = state.part04Data.find(item => item.id === state.part04ActiveSection);
        if (!section) return;
        
        if (tabName === "theory") {
            renderTheoryP4(section);
        } else if (tabName === "vocabulary") {
            renderVocabularyP4(section);
        } else if (tabName === "examples") {
            renderExamplesP4(section);
        } else if (tabName === "practice") {
            renderPracticeP4(section);
        } else if (tabName === "dictation") {
            renderDictationP4(section);
        }
    }

    /* -------------------------------------------------------------
       5.5 TRANSLATION HTML BUILDERS
       ------------------------------------------------------------- */
    function renderQuestionTextHtmlP4(q, idLabel, textPrefix = "") {
        let qText = q.question;
        if (qText) {
            qText = qText.replace(/^(?:<[^>]*>|\s)*Question\s*\d+[\.\:]?(?:<\/[^>]*>|\s)*/i, "");
            if (qText.includes("PRACTICE") || qText.includes("Example") || qText.includes("EXAMPLE")) {
                textPrefix = "";
            }
        }
        const qViet = q.vietnamese_question || "";
        
        let graphicHtml = "";
        const lowerQText = (qText || "").toLowerCase();
        const lowerQViet = (qViet || "").toLowerCase();
        const isVisual = lowerQText.includes("look at the graphic") || 
                         lowerQText.includes("look at the map") ||
                         lowerQText.includes("look at the schedule") ||
                         lowerQText.includes("look at the chart") ||
                         lowerQText.includes("look at the diagram") ||
                         lowerQViet.includes("quan sát hình") ||
                         lowerQViet.includes("nhìn vào hình") ||
                         lowerQViet.includes("quan sát sơ đồ") ||
                         lowerQViet.includes("nhìn vào sơ đồ");
                         
        if (isVisual) {
            const imgSrc = q.graphic || q.image || null;
            if (imgSrc) {
                graphicHtml = `
                    <div class="visual-graphic-container" style="margin: 16px 0; text-align: center; width: 100%;">
                        <img class="visual-graphic-img" 
                             src="${imgSrc}" 
                             onerror="this.style.display='none';"
                             style="max-width: 100%; max-height: 450px; border: 2px solid var(--border); border-radius: 8px; box-shadow: 0 4px 12px rgba(0,0,0,0.15); display: block; margin: 0 auto;" 
                             alt="Look at the graphic">
                    </div>
                `;
            }
        }

        if (!qViet) {
            return `
                <div class="question-text" style="font-size: 1.25rem; font-weight: 700; line-height: 1.5; color: var(--text-main); margin-bottom: 16px;">${textPrefix}${qText}</div>
                ${graphicHtml}
            `;
        }
        
        return `
            <div class="question-text-wrapper" style="cursor: pointer; width: 100%;" onclick="const t = this.querySelector('.q-trans'); t.style.display = t.style.display === 'block' ? 'none' : 'block'; event.stopPropagation();" title="Click vào câu hỏi để xem dịch nghĩa">
                <div class="question-text" style="margin-bottom: 16px; text-align: left; width: 100%; font-size: 1.25rem; font-weight: 700; line-height: 1.5; color: var(--text-main);">
                    ${textPrefix}${qText}
                </div>
                <div class="q-trans" style="display: none;">
                    ${qViet}
                </div>
            </div>
            ${graphicHtml}
        `;
    }

    function renderChoicesHtml(q, isReview = false, userAnswer = null) {
        let choicesHtml = "";
        Object.keys(q.choices).forEach(key => {
            const optText = q.choices[key];
            const optViet = q.vietnamese_choices ? q.vietnamese_choices[key] : "";
            
            let extraClass = "";
            if (isReview) {
                extraClass = "checked-done";
                if (key === q.answer) {
                    extraClass += " correct";
                } else if (key === userAnswer) {
                    extraClass += " incorrect";
                }
            }
            
            let transDiv = "";
            if (optViet) {
                transDiv = `
                    <div class="c-trans" style="display: none; color: var(--color-purple); font-size: 0.88rem; font-style: italic; margin-top: 6px; text-align: left; width: 100%; border-left: 2px solid var(--color-purple); padding-left: 8px; line-height: 1.4; font-weight: 500;">
                        ${optViet}
                    </div>
                `;
            }
            
            choicesHtml += `
                <button class="choice-option ${extraClass}" data-key="${key}" data-slide="${q.slide_index}" data-q-slide="${q.slide_index}" style="display: flex; flex-direction: column; align-items: flex-start; padding: 14px 18px; width: 100%; margin-bottom: 4px;">
                    <div style="display: flex; align-items: center; width: 100%;">
                        <div class="choice-radio-circle" style="width: 24px; height: 24px; margin-right: 16px;"></div>
                        <div class="choice-letter" style="margin-right: 16px; flex-shrink: 0; font-size: 1.15rem; font-weight: 800;">${key}</div>
                        <div class="choice-text" style="flex: 1; text-align: left; font-weight: 600; font-size: 1.15rem; color: var(--text-main); line-height: 1.4;">${optText}</div>
                    </div>
                    ${transDiv}
                </button>
            `;
        });
        return choicesHtml;
    }

    function renderTranscriptHtml(transcriptList, vietTranscriptList, audioFile) {
        let html = "";
        const activePart = state.currentPart || "part03";
        transcriptList.forEach((line, idx) => {
            const lineViet = vietTranscriptList && vietTranscriptList[idx] ? vietTranscriptList[idx] : "";
            let transHtml = "";
            if (lineViet) {
                const cleanViet = lineViet.replace(/^[A-Za-z0-9]+[-A-Za-z0-9]*\s*:\s*/, "");
                const highlightedViet = cleanViet.replace(/(\(\d+\)[^.?!]*(?:[.?!]|$))/g, '<strong style="color: #ff3333; font-style: italic;">$1</strong>');
                transHtml = `<div class="line-trans-text" style="color: var(--text-muted); font-size: 0.94rem; font-style: italic; margin-top: 6px; border-left: 2px solid var(--border); padding-left: 10px; line-height: 1.55;">${highlightedViet}</div>`;
            }
            let speakerPrefix = "";
            let bodyRaw = line;
            const spMatch = line.match(/^(?:<strong>)?([A-Za-z0-9]+[-A-Za-z0-9]*)(?:<\/strong>)?\s*:\s*/i);
            if (spMatch) {
                speakerPrefix = `<strong style="color: var(--accent-ink); font-weight: 700;">${spMatch[1]}:</strong> `;
                bodyRaw = line.slice(spMatch[0].length);
            }
            let formattedBody = bodyRaw.replace(/(\(\d+\)[^.?!]*(?:[.?!]|$))/g, '<strong style="color: #ff3333; font-style: italic;">$1</strong>');
            const finalLine = (audioFile && window.clickableTranscript && typeof window.clickableTranscript.wrapLineHtml === "function")
                ? window.clickableTranscript.wrapLineHtml(formattedBody, speakerPrefix, audioFile, idx, activePart)
                : (speakerPrefix + formattedBody);
            html += `
                <div class="transcript-line-wrapper" style="margin-bottom: 14px; padding-bottom: 10px; border-bottom: 1px dashed var(--border); text-align: left;">
                    <p class="transcript-line" style="margin: 0; font-size: 0.98rem; font-weight: 400; line-height: 1.65; color: var(--text-main);">${finalLine}</p>
                    ${transHtml}
                </div>
            `;
        });
        return html;
    }

    function renderScriptCardHtml(idLabel, transcriptHtml, explanationHtml) {
        return `
            <div class="reveal-script-card hidden" id="reveal-card-${idLabel}">
                <div class="reveal-header" id="header-reveal-${idLabel}">
                    <span><strong>📄 TRANSCRIPT & GIẢI THÍCH ĐÁP ÁN</strong></span>
                    ${icons.chevronDown}
                </div>
                <div class="reveal-content" id="reveal-content-${idLabel}" style="padding: 20px; text-align: left;">
                    ${explanationHtml}
                    <h4 style="margin: 22px 0 14px 0; font-size: 0.98rem; font-weight: 700; text-transform: uppercase; color: var(--color-purple); display: flex; align-items: center; gap: 8px; border-bottom: 1px solid var(--border); padding-bottom: 8px; letter-spacing: 0.02em;">
                        🎤 TRANSCRIPT BÀI NGHE
                    </h4>
                    ${transcriptHtml}
                </div>
            </div>
        `;
    }

    function hookScriptCardToggler(idLabel) {
        setTimeout(() => {
            const revHeader = document.getElementById(`header-reveal-${idLabel}`);
            const revContent = document.getElementById(`reveal-content-${idLabel}`);
            if (revHeader && revContent) {
                revHeader.addEventListener("click", () => {
                    revContent.classList.toggle("open");
                    const svg = revHeader.querySelector("svg");
                    if (svg) {
                        if (revContent.classList.contains("open")) {
                            svg.outerHTML = icons.chevronUp;
                        } else {
                            svg.outerHTML = icons.chevronDown;
                        }
                    }
                });
            }
        }, 50);
    }

    /* -------------------------------------------------------------
       6. RENDERING DETAILS (THEORY, VOCABULARY, EXAMPLES, PRACTICE)
       ------------------------------------------------------------- */
    
    // A. THEORY
    function renderTheoryP4(section) {
        theoryContentAreaP4.innerHTML = "";
        theoryContentAreaP4.style.maxWidth = "1000px";
        theoryContentAreaP4.style.margin = "0 auto";
        
        if (!section.theory || section.theory.length === 0) {
            theoryContentAreaP4.innerHTML = "<p style='color: var(--text-muted); font-weight: 700;'>Không có lý thuyết cho phần này.</p>";
            return;
        }
        
        // Custom interactive landing page for Section Overview (Inspired by Speaking website design elements)
        if (section.id === "overview") {
            theoryContentAreaP4.innerHTML = `
                <div class="overview-hero-p3">
                    <div class="overview-tag">
                        <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.5"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>
                        Part 04: Short Talks
                    </div>
                    <h2 class="overview-title">TỔNG QUAN NỘI DUNG PHẦN 04</h2>
                    <p class="overview-desc">Học cách nghe hiểu các bài nói chuyện ngắn, nắm bắt từ khóa và phản xạ chọn đáp án nhanh chóng trong bài nghe.</p>
                    
                    <div class="stats-container">
                        <div class="stat-card">
                            <div class="stat-icon"><svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg></div>
                            <div class="stat-info">
                                <strong>30 Câu Hỏi</strong>
                                <span>Từ câu 71 đến câu 100</span>
                            </div>
                        </div>
                        <div class="stat-card">
                            <div class="stat-icon"><svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg></div>
                            <div class="stat-info">
                                <strong>10 Bài Nói</strong>
                                <span>Bài nói chuyện ngắn</span>
                            </div>
                        </div>
                        <div class="stat-card">
                            <div class="stat-icon"><svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg></div>
                            <div class="stat-info">
                                <strong>1 Người</strong>
                                <span>Số lượng người nói</span>
                            </div>
                        </div>
                    </div>
                </div>

                <div class="rules-header">
                    <svg viewBox="0 0 24 24" width="32" height="32" fill="none" stroke="var(--accent-ink)" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="18" rx="2" ry="2"/><line x1="9" y1="9" x2="15" y2="9"/><line x1="9" y1="13" x2="15" y2="13"/><line x1="9" y1="17" x2="15" y2="17"/></svg> 
                    <span>CẤU TRÚC VÀ CÁC QUY TẮC TRỌNG TÂM</span>
                </div>

                <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(240px, 1fr)); gap: 20px; margin-bottom: 40px;">
                    <div class="rule-card">
                        <div class="rule-icon"><svg viewBox="0 0 24 24" width="28" height="28" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg></div>
                        <h4>10 Bài Nói</h4>
                        <p>Mỗi bài nói chuyện ngắn gồm 03 câu hỏi đi kèm. Nội dung thường xoay quanh các thông báo trong công việc, tin tức, diễn văn, và đời sống hàng ngày...</p>
                    </div>
                    <div class="rule-card">
                        <div class="rule-icon"><svg viewBox="0 0 24 24" width="28" height="28" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 18v-6a9 9 0 0 1 18 0v6"/><path d="M21 19a2 2 0 0 1-2 2h-1a2 2 0 0 1-2-2v-3a2 2 0 0 1 2-2h3zM3 19a2 2 0 0 0 2 2h1a2 2 0 0 0 2-2v-3a2 2 0 0 0-2-2H3z"/></svg></div>
                        <h4>Chỉ Được Nghe 1 Lần</h4>
                        <p>Thí sinh không được nghe lại lần thứ hai. Hãy tập trung cao độ ngay khi âm thanh bắt đầu phát và không phân tâm khi bỏ lỡ từ khóa.</p>
                    </div>
                    <div class="rule-card">
                        <div class="rule-icon"><svg viewBox="0 0 24 24" width="28" height="28" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/></svg></div>
                        <h4>Tận Dụng Thời Gian Chờ</h4>
                        <p>Trong khi băng đọc câu hỏi, hãy tranh thủ đánh dấu đáp án và <strong>đọc trước bộ câu hỏi tiếp theo</strong> để dự đoán nội dung bài nói sắp nghe.</p>
                    </div>
                </div>
                <div class="rules-header">
                    <svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="var(--accent-ink)" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/></svg>
                    <span>ĐỀ THI THỰC TẾ MẪU (ETS 2026 – TEST 1)</span>
                </div>
                <div class="overview-samples-grid">
                    <figure class="overview-sample-card">
                        <figcaption>Hướng dẫn &amp; dạng câu hỏi thường (Câu 71–73, 77–79)</figcaption>
                        <div class="overview-sample-img-wrap">
                            <img src="data/graphics/overview_p4_sample_ets26.png" alt="Hướng dẫn &amp; dạng câu hỏi thường (Câu 71–73, 77–79)" loading="lazy">
                        </div>
                    </figure>
                    <figure class="overview-sample-card">
                        <figcaption>Dạng câu hỏi kết hợp bảng biểu / hình ảnh (Câu 95–97)</figcaption>
                        <div class="overview-sample-img-wrap">
                            <img src="data/graphics/overview_p4_graphic_ets26.png" alt="Dạng câu hỏi kết hợp bảng biểu / hình ảnh (Câu 95–97)" loading="lazy">
                        </div>
                    </figure>
                </div>
            `;
            return;
        }
        
        const docContainer = document.createElement("div");
        docContainer.className = "theory-document";
        docContainer.style.background = "var(--bg-card)";
        docContainer.style.border = "1px solid var(--border)";
        docContainer.style.padding = "35px 40px";
        docContainer.style.color = "var(--text-main)";
        docContainer.style.lineHeight = "1.75";
        docContainer.style.textAlign = "left";
        
        // Shared helper for robust theory line cleaning and auto-splitting of glued bullets/questions
        function cleanAndSplitTheoryLines(rawLines) {
            const lines = [];
            if (!rawLines || !Array.isArray(rawLines)) return lines;

            rawLines.forEach(l => {
                let text = (l || "").trim();
                if (!text) return;

                // 1. Glued header + subheader
                const mergedHeader = text.match(/^(<strong><span[^>]*>[^<]+<\/span><\/strong>)(<strong><span[^>]*>[^<]+<\/span><\/strong>)$/i);
                if (mergedHeader) {
                    lines.push(mergedHeader[1]);
                    lines.push(mergedHeader[2]);
                    return;
                }

                // 2. Glued note from question
                const gluedNote = text.match(/^(.*?)(?:(?<=\S)\s+|(?:<br\s*\/?>)+)((?:💡\s*|⚠️\s*)?<strong>\s*(?:Chú ý|Lưu ý|CHÚ Ý|LƯU Ý).*)$/i);
                if (gluedNote) {
                    const prefixText = gluedNote[1].replace(/<[^>]*>/g, '').replace(/^[💡⚠️•o◦\-\*\s]+/u, '').trim();
                    if (prefixText.length > 0) {
                        cleanAndSplitTheoryLines([gluedNote[1]]).forEach(x => lines.push(x));
                        lines.push(gluedNote[2]);
                        return;
                    }
                }

                // 3. Normalize tabs
                text = text.replace(/\\t|\t/g, " ");

                // 4. Split multiple questions/bullets in one string (?o, </em>o, etc.)
                let normalized = text
                    .replace(/\?\s*(?:o|•|◦)\s+(?=[A-ZÀ-Ỹ<])/g, "?\n---SPLIT---\n• ")
                    .replace(/<\/em>\s*(?:o|•|◦)\s*<em>/gi, "</em>\n---SPLIT---\n• <em>")
                    .replace(/<\/em>\s*(?:o|•|◦)\s+(?=[A-ZÀ-Ỹ<])/gi, "</em>\n---SPLIT---\n• ")
                    .replace(/([a-zà-ỹ0-9\.\!\>])\s+o\s+([A-ZÀ-Ỹ])/g, "$1\n---SPLIT---\n• $2");

                if (normalized.includes("\n---SPLIT---\n")) {
                    let openContext = "";
                    normalized.split("\n---SPLIT---\n").forEach(part => {
                        let p = part.trim();
                        if (!p) return;
                        
                        if (openContext && !p.startsWith("<")) {
                            p = openContext + p;
                        }
                        
                        const openTags = [];
                        const tagRegex = /<\/?([a-z0-9]+)(?:\s+[^>]*)?>/gi;
                        let m;
                        while ((m = tagRegex.exec(p)) !== null) {
                            const fullTag = m[0];
                            const tagName = m[1].toLowerCase();
                            if (fullTag.startsWith("</")) {
                                if (openTags.length > 0 && openTags[openTags.length - 1].name === tagName) {
                                    openTags.pop();
                                }
                            } else if (!fullTag.endsWith("/>") && !["br", "hr", "img", "input"].includes(tagName)) {
                                openTags.push({ name: tagName, fullTag: fullTag });
                            }
                        }
                        
                        openContext = openTags.map(t => t.fullTag).join("");
                        
                        for (let i = openTags.length - 1; i >= 0; i--) {
                            p += "</" + openTags[i].name + ">";
                        }

                        if (!/^(?:•|o|◦|-)\s+/i.test(p) && !p.startsWith("<h") && !p.startsWith("<div") && !p.startsWith("<strong>")) {
                            p = "• " + p;
                        }
                        lines.push(p);
                    });
                    return;
                }

                lines.push(text);
            });

            return lines;
        }

        let docHtml = "";
        
        section.theory.forEach((slide, sIdx) => {
            const rawLines = slide.text;
            if (!rawLines || rawLines.length === 0) return;
            
            const lines = cleanAndSplitTheoryLines(rawLines);
            
            lines.forEach((line, lIdx) => {
                let cleanLine = line.trim();
                if (!cleanLine) return;
                
                cleanLine = cleanLine.replace(/\\t|\t/g, "").trim();
                const rawText = cleanLine.replace(/<[^>]*>/g, "").trim();

                // 1. Callout / Note / Tip check
                const isCallout = /^(?:💡|⚠️|LƯU Ý|Lưu ý|CHÚ Ý|Chú ý|Ghi nhớ)/i.test(rawText) ||
                    /^<strong>\s*(?:LƯU Ý|Lưu ý|CHÚ Ý|Chú ý|Ghi nhớ)/i.test(cleanLine) ||
                    cleanLine.includes("<strong>Chú ý:") || cleanLine.includes("<strong>Lưu ý:");

                if (isCallout) {
                    const bodyContent = cleanLine.replace(/^(?:💡|⚠️)\s*/u, "").trim();
                    if (!bodyContent.replace(/<[^>]*>/g, "").trim()) return;

                    let icon = "💡";
                    if (/^⚠️/u.test(rawText)) {
                        icon = "⚠️";
                    } else if (/^💡/u.test(rawText)) {
                        icon = "💡";
                    } else if (/^(?:CHÚ Ý|Chú ý)/i.test(rawText) || cleanLine.includes("Chú ý")) {
                        icon = "⚠️";
                    }
                    docHtml += `
                        <div class="theory-callout-card">
                            <span class="callout-icon">${icon}</span>
                            <div class="callout-body">${bodyContent}</div>
                        </div>
                    `;
                    return;
                }

                // 2. Main Header check (e.g. "5. CÂU HỎI LÝ DO/NGUYÊN NHÂN")
                const isMainHeader = (sIdx === 0 && lIdx === 0) || 
                    (/^\d+\.\s+CÂU HỎI/i.test(rawText) || /^[IVXLCDM]+\.\s+/i.test(rawText) || 
                    (rawText.toUpperCase() === rawText && rawText.length > 5 && rawText.length < 80 && !rawText.includes("LƯU Ý") && !rawText.includes("CHÚ Ý") && !rawText.includes("CÁCH LÀM")));

                if (isMainHeader) {
                    if (sIdx > 0 || lIdx > 0) {
                        docHtml += `<hr style="border: none; border-top: 1px solid var(--border); margin: 40px 0 30px 0;">`;
                    }
                    docHtml += `
                        <h3 class="theory-main-header">
                            ${cleanLine}
                        </h3>
                    `;
                    return;
                }

                // 3. Bullet list check
                const htmlBulletRegex = /^((?:<[^>]+>\s*)*)(•|o|-|\*|◦)\s+/i;
                const bulletMatch = cleanLine.match(htmlBulletRegex);
                if (bulletMatch) {
                    const bulletChar = bulletMatch[2];
                    const cleanedHtml = cleanLine.replace(htmlBulletRegex, "$1").trim();
                    const isExample = bulletChar === "o" || bulletChar === "-";
                    const bulletClass = isExample ? "theory-bullet example-bullet" : "theory-bullet main-bullet";
                    
                    docHtml += `
                        <div class="${bulletClass}">
                            <span>${cleanedHtml}</span>
                        </div>
                    `;
                    return;
                }

                // 4. Sub-header check
                const isSubHeader = ((cleanLine.startsWith("<strong>") && cleanLine.endsWith("</strong>")) || 
                    /^\d+(\.\d+)*\./.test(rawText) || 
                    /^(Một số|Dấu hiệu|Các dạng|Cách làm|Chiến thuật|Nhận biết|Thông tin)/i.test(rawText)) && rawText.length < 130;

                if (isSubHeader) {
                    docHtml += `
                        <h4 class="theory-sub-header">
                            ${cleanLine}
                        </h4>
                    `;
                    return;
                }

                // Custom block element check (e.g. styled cards, tables)
                if (cleanLine.startsWith("<div") || cleanLine.startsWith("<table")) {
                    docHtml += cleanLine;
                    return;
                }

                // 5. Default paragraph
                docHtml += `
                    <p class="theory-para">
                        ${cleanLine}
                    </p>
                `;
            });
        });
        
        docContainer.innerHTML = docHtml;
        theoryContentAreaP4.appendChild(docContainer);
    }
     
    // B. VOCABULARY
    function renderVocabularyP4(section) {
        vocabularyContentAreaP4.innerHTML = "";
        vocabularyContentAreaP4.style.maxWidth = "1000px";
        vocabularyContentAreaP4.style.margin = "0 auto";
        
        if (!section.vocabulary || section.vocabulary.length === 0) {
            vocabularyContentAreaP4.innerHTML = "<p style='color: var(--text-muted); font-weight: 700;'>Không có từ vựng cho phần này.</p>";
            return;
        }
        
        section.vocabulary.forEach(slide => {
            const card = document.createElement("div");
            card.className = "vocabulary-card";
            
            const titleText = slide.text[0] || "Từ Vựng";
            const subtitleText = slide.text.length > 1 ? slide.text[1] : "";
            const bullets = slide.text.slice(2);
            
            let bulletsHtml = "";
            bullets.forEach(b => {
                let cleanB = b.trim();
                cleanB = cleanB.replace(/^(o|•|-|\*)\s+/, "");
                bulletsHtml += `
                    <li class="vocabulary-bullet">
                        <span>${cleanB}</span>
                    </li>
                `;
            });
            
            let subtitleHtml = "";
            if (subtitleText) {
                subtitleHtml = `<div class="vocabulary-card-subtitle">${subtitleText}</div>`;
            }
            
            card.innerHTML = `
                <div class="vocabulary-card-header">
                    <span class="vocabulary-card-title">${titleText}</span>
                    <span class="slide-num-tag">Slide ${slide.slide_index}</span>
                </div>
                ${subtitleHtml}
                <ul class="vocabulary-bullet-list">
                    ${bulletsHtml || `<li class="vocabulary-bullet"><span>${titleText}</span></li>`}
                </ul>
            `;
            
            vocabularyContentAreaP4.appendChild(card);
        });
    }
    
    // C. EXAMPLES
    function renderExamplesP4(section) {
        examplesContentAreaP4.innerHTML = "";
        examplesContentAreaP4.style.maxWidth = "1000px";
        examplesContentAreaP4.style.margin = "0 auto";
        
        if (!section.examples || section.examples.length === 0) {
            examplesContentAreaP4.innerHTML = "<p style='color: var(--text-muted); font-weight: 700;'>Không có câu hỏi ví dụ.</p>";
            return;
        }
        
        if (section.type === "topic" || section.type === "test") {
            // Render example sets for topics
            section.examples.forEach((set, setIdx) => {
                const setWrapper = document.createElement("div");
                setWrapper.className = "practice-set-card";
                setWrapper.style.padding = "32px";
                setWrapper.style.marginBottom = "32px";
                setWrapper.style.border = "1px solid var(--border)";
                setWrapper.style.background = "rgba(255, 255, 255, 0.02)";
                setWrapper.style.borderRadius = "12px";
                setWrapper.style.boxShadow = "0 8px 24px rgba(0,0,0,0.04)";
                
                const setHeader = document.createElement("h3");
                setHeader.style.fontSize = "1.1rem";
                setHeader.style.marginBottom = "16px";
                setHeader.style.fontWeight = "800";
                setHeader.textContent = `VÍ DỤ MINH HỌA: ĐOẠN HỘI THOẠI ${set.set_index}`;
                setWrapper.appendChild(setHeader);
                
                const audioDiv = document.createElement("div");
                setWrapper.appendChild(audioDiv);
                createAudioPlayer(set.audio, audioDiv);

                if (set.image) {
                    const imgDiv = document.createElement("div");
                    imgDiv.style.textAlign = "center";
                    imgDiv.style.marginTop = "16px";
                    imgDiv.style.marginBottom = "20px";
                    const imgSrc = set.image.startsWith("http") || set.image.startsWith("data/") || set.image.startsWith("media/")
                        ? set.image
                        : `data/graphics/part04/${set.image}`;
                    imgDiv.innerHTML = `<img src="${imgSrc}" alt="Graphic for Example ${set.set_index}" style="max-width: 100%; max-height: 450px; border-radius: 8px; border: 1px solid var(--border); box-shadow: 0 4px 12px rgba(0,0,0,0.08);" />`;
                    setWrapper.appendChild(imgDiv);
                }
                
                const qListDiv = document.createElement("div");
                setWrapper.appendChild(qListDiv);
                
                const userSelections = {};
                const submitBtn = document.createElement("button");
                submitBtn.className = "btn btn-primary";
                submitBtn.style.margin = "20px 0";
                submitBtn.style.padding = "12px 24px";
                submitBtn.style.fontWeight = "700";
                submitBtn.style.borderRadius = "0px !important";
                submitBtn.textContent = "KIỂM TRA";
                submitBtn.disabled = true;

                set.questions.forEach(q => {
                    const qCard = document.createElement("div");
                    qCard.className = "question-block";
                    qCard.style.padding = "20px";
                    qCard.style.marginTop = "16px";
                    
                    const choicesHtml = renderChoicesHtml(q, false);
                    const questionTextHtml = renderQuestionTextHtmlP4(q, `exset-q-${q.slide_index}`, `<strong>QUESTION ${q.id}:</strong> `);
                    
                    qCard.innerHTML = `
                        ${questionTextHtml}
                        <div class="choices-stack" style="margin-top: 12px;">
                            ${choicesHtml}
                        </div>
                    `;
                    
                    qListDiv.appendChild(qCard);
                    
                    const options = qCard.querySelectorAll(".choice-option");
                    options.forEach(opt => {
                        opt.addEventListener("click", () => {
                            if (opt.classList.contains("checked-done")) {
                                const t = opt.querySelector(".c-trans");
                                if (t) t.style.display = t.style.display === "block" ? "none" : "block";
                                return;
                            }
                            
                            // Toggle translation inline on click
                            const t = opt.querySelector(".c-trans");
                            if (t) t.style.display = t.style.display === "block" ? "none" : "block";
                            
                            const key = opt.getAttribute("data-key");
                            userSelections[q.slide_index] = key;
                            
                            options.forEach(o => o.classList.remove("selected"));
                            opt.classList.add("selected");
                            
                            let allSelected = true;
                            set.questions.forEach(qi => {
                                if (!userSelections[qi.slide_index]) {
                                    allSelected = false;
                                }
                            });
                            submitBtn.disabled = !allSelected;
                        });
                    });
                });
                
                setWrapper.appendChild(submitBtn);
                
                // Aggregate explanations
                let explanationHtml = "";
                set.questions.forEach(sq => {
                    if (sq.explanation) {
                        explanationHtml += `
                            <div class="explanation-box" style="margin-bottom: 16px; padding: 14px 18px; border: 1px solid var(--border); border-left: 4px solid var(--color-blue); background: rgba(59, 130, 246, 0.015);">
                                <h5 style="color: var(--color-blue); margin: 0 0 10px 0; font-size: 0.98rem; font-weight: 700; text-transform: uppercase; letter-spacing: 0.02em;">
                                    Giải thích QUESTION ${sq.id}:
                                </h5>
                                <div class="explanation-body" style="font-size: 0.98rem; line-height: 1.65; color: var(--text-main);">
                                    ${sq.explanation}
                                </div>
                            </div>
                        `;
                    }
                });
                
                const transcriptHtml = renderTranscriptHtml(set.transcript, set.vietnamese_transcript, set.audio);
                const scriptCard = document.createElement("div");
                scriptCard.innerHTML = renderScriptCardHtml(`exset-${set.set_index}`, transcriptHtml, explanationHtml);
                const innerScriptCard = scriptCard.firstElementChild;
                innerScriptCard.classList.add("hidden");
                
                setWrapper.appendChild(innerScriptCard);
                hookScriptCardToggler(`exset-${set.set_index}`);
                
                submitBtn.addEventListener("click", () => {
                    let setCorrectCount = 0;
                    set.questions.forEach(q => {
                        const key = userSelections[q.slide_index];
                        const qOptions = qListDiv.querySelectorAll(`.choice-option[data-q-slide="${q.slide_index}"]`);
                        qOptions.forEach(o => {
                            const oKey = o.getAttribute("data-key");
                            o.classList.remove("selected");
                            o.classList.add("checked-done");
                            if (oKey === q.answer) {
                                o.classList.add("correct");
                            } else if (oKey === key) {
                                o.classList.add("incorrect");
                            }
                            const t = o.querySelector(".c-trans");
                            if (t) t.style.display = "block";
                        });
                        if (key === q.answer) {
                            spawnConfetti(25);
                            setCorrectCount++;
                        }
                    });
                    if (setCorrectCount >= 2) {
                        SoundEffects.playCorrect();
                    } else {
                        SoundEffects.playWrong();
                    }
                    innerScriptCard.classList.remove("hidden");
                    submitBtn.style.display = "none";
                });
                
                examplesContentAreaP4.appendChild(setWrapper);
            });
        } else {
            // Render single examples for subsections
            section.examples.forEach((ex, exIdx) => {
                const wrapper = document.createElement("div");
                wrapper.className = "question-wrapper-group";
                wrapper.style.marginBottom = "24px";
                
                const audioDiv = document.createElement("div");
                wrapper.appendChild(audioDiv);
                createAudioPlayer(ex.audio, audioDiv);
                
                const qCard = document.createElement("div");
                qCard.className = "question-block";
                qCard.style.padding = "24px";
                
                const choicesHtml = renderChoicesHtml(ex, false);
                const questionTextHtml = renderQuestionTextHtmlP4(ex, `ex-single-${ex.slide_index}`, `<strong><span style="color: #FF0000;">EXAMPLE ${String(exIdx + 1).padStart(2, "0")}</span></strong><br>`);
                
                let explanationHtml = "";
                if (ex.explanation) {
                    explanationHtml = `
                        <div class="explanation-box" style="margin-bottom: 16px; padding: 14px 18px; border: 1px solid var(--border); border-left: 4px solid var(--color-blue); background: rgba(59, 130, 246, 0.015);">
                            <h5 style="color: var(--color-blue); margin: 0 0 10px 0; font-size: 0.98rem; font-weight: 700; text-transform: uppercase; letter-spacing: 0.02em;">
                                GIẢI THÍCH ĐÁP ÁN:
                            </h5>
                            <div class="explanation-body" style="font-size: 0.98rem; line-height: 1.65; color: var(--text-main);">
                                ${ex.explanation}
                            </div>
                        </div>
                    `;
                }
                
                const transcriptHtml = renderTranscriptHtml(ex.transcript, ex.vietnamese_transcript, ex.audio);
                
                qCard.innerHTML = `
                    ${questionTextHtml}
                    <div class="choices-stack" style="margin-top: 16px;">
                        ${choicesHtml}
                    </div>
                    <div style="margin-top: 16px; text-align: right;">
                        <button class="btn btn-primary" id="btn-check-ex-${ex.slide_index}" style="padding: 10px 20px; font-weight: 700;" disabled>KIỂM TRA</button>
                    </div>
                    ${renderScriptCardHtml(`ex-${ex.slide_index}`, transcriptHtml, explanationHtml)}
                `;
                
                wrapper.appendChild(qCard);
                examplesContentAreaP4.appendChild(wrapper);
                hookScriptCardToggler(`ex-${ex.slide_index}`);
                
                const checkBtn = qCard.querySelector(`#btn-check-ex-${ex.slide_index}`);
                const options = qCard.querySelectorAll(".choice-option");
                let selectedKey = null;

                options.forEach(opt => {
                    opt.addEventListener("click", () => {
                        if (opt.classList.contains("checked-done")) {
                            const t = opt.querySelector(".c-trans");
                            if (t) t.style.display = t.style.display === "block" ? "none" : "block";
                            return;
                        }
                        
                        // Toggle option translation inline on click
                        const t = opt.querySelector(".c-trans");
                        if (t) t.style.display = t.style.display === "block" ? "none" : "block";
                        
                        selectedKey = opt.getAttribute("data-key");
                        options.forEach(o => o.classList.remove("selected"));
                        opt.classList.add("selected");
                        checkBtn.disabled = false;
                    });
                });

                checkBtn.addEventListener("click", () => {
                    options.forEach(o => {
                        const oKey = o.getAttribute("data-key");
                        o.classList.remove("selected");
                        o.classList.add("checked-done");
                        if (oKey === ex.answer) {
                            o.classList.add("correct");
                        } else if (oKey === selectedKey) {
                            o.classList.add("incorrect");
                        }
                    });
                    if (selectedKey === ex.answer) {
                        spawnConfetti(35);
                        SoundEffects.playCorrect();
                    } else {
                        SoundEffects.playWrong();
                    }
                    // Auto-reveal translations and expand explanation/transcript
                    qCard.querySelectorAll(".c-trans").forEach(t => t.style.display = "block");
                    const qTrans = qCard.querySelector(".q-trans");
                    if (qTrans) qTrans.style.display = "block";
                    const scriptCardElement = qCard.querySelector(`#reveal-card-ex-${ex.slide_index}`);
                    if (scriptCardElement) {
                        scriptCardElement.classList.remove("hidden");
                        const revContent = scriptCardElement.querySelector(".reveal-content");
                        if (revContent) revContent.classList.add("open");
                        const svg = scriptCardElement.querySelector(".reveal-header svg");
                        if (svg) svg.outerHTML = icons.chevronUp;
                    }
                    checkBtn.style.display = "none";
                });
            });
        }
    }
    
    // D. PRACTICE EXERCISES
    function renderPracticeP4(section) {
        practiceContentAreaP4.innerHTML = "";
        
        if (section.type === "subsection" || section.type === "overview" || section.type === "tips") {
            renderPracticeQuestionsP4(section.practice, section);
        } else if (section.type === "topic" || section.type === "test") {
            renderPracticeSetsP4(section.practice_sets, section);
        }
    }
    
    function renderPracticeQuestionsP4(questions, section) {
        if (!questions || questions.length === 0) {
            practiceContentAreaP4.innerHTML = "<p style='color: var(--text-muted); font-weight: 700;'>Bài tập đang được cập nhật.</p>";
            return;
        }

        // Initialize quiz state if needed
        if (!state.quiz.questions || state.quiz.sectionId !== section.id) {
            state.quiz = {
                sectionId: section.id,
                questions: questions,
                currentIdx: 0,
                score: 0,
                reviewMode: false,
                answers: {}
            };
        }

        if (state.quiz.reviewMode) {
            renderPracticeQuestionsReviewP4(questions, section);
            return;
        }

        const currentIdx = state.quiz.currentIdx;
        
        if (currentIdx >= questions.length) {
            renderPracticeQuestionsSummaryP4(questions, section);
            return;
        }

        const q = questions[currentIdx];
        practiceContentAreaP4.innerHTML = "";

        // Progress Header
        const progressHeader = document.createElement("div");
        progressHeader.className = "quiz-progress-header";
        progressHeader.style.display = "flex";
        progressHeader.style.justifyContent = "space-between";
        progressHeader.style.alignItems = "center";
        progressHeader.style.marginBottom = "20px";
        progressHeader.style.padding = "14px 20px";
        progressHeader.style.background = "rgba(255, 255, 255, 0.015)";
        progressHeader.style.border = "1px solid var(--border)";
        
        const progressText = document.createElement("span");
        progressText.style.fontWeight = "700";
        progressText.style.fontSize = "0.9rem";
        progressText.style.color = "var(--text-main)";
        progressText.textContent = `CÂU HỎI ${currentIdx + 1} / ${questions.length}`;
        
        const scoreText = document.createElement("span");
        scoreText.className = "score-text-display";
        scoreText.style.fontWeight = "800";
        scoreText.style.fontSize = "0.95rem";
        scoreText.textContent = `ĐÚNG: ${state.quiz.score} / ${questions.length}`;
        
        progressHeader.appendChild(progressText);
        progressHeader.appendChild(scoreText);
        practiceContentAreaP4.appendChild(progressHeader);

        // Active Question Card
        const wrapper = document.createElement("div");
        wrapper.className = "question-wrapper-group";
        wrapper.style.marginBottom = "24px";
        
        const audioDiv = document.createElement("div");
        wrapper.appendChild(audioDiv);
        createAudioPlayer(q.audio, audioDiv);
        
        const qCard = document.createElement("div");
        qCard.className = "question-block";
        qCard.style.padding = "24px";
        
        const choicesHtml = renderChoicesHtml(q, false);
        const questionTextHtml = renderQuestionTextHtmlP4(q, `pr-${q.slide_index}`, `<strong>QUESTION:</strong> `);
        
        let explanationHtml = "";
        if (q.explanation) {
            explanationHtml = `
                <div class="explanation-box" style="margin-bottom: 16px; padding: 14px 18px; border: 1px solid var(--border); border-left: 4px solid var(--color-blue); background: rgba(59, 130, 246, 0.015);">
                    <h5 style="color: var(--color-blue); margin: 0 0 10px 0; font-size: 0.98rem; font-weight: 700; text-transform: uppercase; letter-spacing: 0.02em;">
                        GIẢI THÍCH ĐÁP ÁN:
                    </h5>
                    <div class="explanation-body" style="font-size: 0.98rem; line-height: 1.65; color: var(--text-main);">
                        ${q.explanation}
                    </div>
                </div>
            `;
        }
        const transcriptHtml = renderTranscriptHtml(q.transcript, q.vietnamese_transcript, q.audio);
        
        qCard.innerHTML = `
            ${questionTextHtml}
            <div class="choices-stack" style="margin-top: 16px;">
                ${choicesHtml}
            </div>
            ${renderScriptCardHtml(`pr-${q.slide_index}`, transcriptHtml, explanationHtml)}
            <div class="quiz-action-row" style="margin-top: 24px; display: flex; justify-content: space-between; align-items: center;">
                <button class="btn btn-primary" id="quiz-check-btn" style="padding: 12px 24px; font-weight: 700;" disabled>
                    KIỂM TRA
                </button>
                <div style="flex:1;"></div>
                <button class="btn btn-primary" id="quiz-next-btn" style="display: none; padding: 12px 24px; font-weight: 700; align-items: center; gap: 6px;">
                    CÂU TIẾP THEO <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="display:inline-block; vertical-align:middle;"><path d="M5 12h14M12 5l7 7-7 7"/></svg>
                </button>
            </div>
        `;
        
        wrapper.appendChild(qCard);
        practiceContentAreaP4.appendChild(wrapper);
        hookScriptCardToggler(`pr-${q.slide_index}`);
        
        const checkBtn = qCard.querySelector("#quiz-check-btn");
        const nextBtn = qCard.querySelector("#quiz-next-btn");
        const options = qCard.querySelectorAll(".choice-option");
        let selectedKey = null;
        
        options.forEach(opt => {
            opt.addEventListener("click", () => {
                if (opt.classList.contains("checked-done")) {
                    const t = opt.querySelector(".c-trans");
                    if (t) t.style.display = t.style.display === "block" ? "none" : "block";
                    return;
                }
                
                // Toggle option translation inline on click
                const t = opt.querySelector(".c-trans");
                if (t) t.style.display = t.style.display === "block" ? "none" : "block";
                
                selectedKey = opt.getAttribute("data-key");
                options.forEach(o => o.classList.remove("selected"));
                opt.classList.add("selected");
                checkBtn.disabled = false;
            });
        });
        
        checkBtn.addEventListener("click", () => {
            state.quiz.answers[q.slide_index] = selectedKey;
            
            options.forEach(o => {
                const oKey = o.getAttribute("data-key");
                o.classList.remove("selected");
                o.classList.add("checked-done");
                if (oKey === q.answer) {
                    o.classList.add("correct");
                } else if (oKey === selectedKey) {
                    o.classList.add("incorrect");
                }
            });
            
            markQuestionAnswered(q.slide_index);
            
            const isCorrect = selectedKey === q.answer;
            if (isCorrect) {
                state.quiz.score++;
                scoreText.textContent = `ĐÚNG: ${state.quiz.score} / ${questions.length}`;
                spawnConfetti(35);
                SoundEffects.playCorrect();
            } else {
                SoundEffects.playWrong();
            }
            
            // Auto-reveal translations and expand explanation/transcript
            qCard.querySelectorAll(".c-trans").forEach(t => t.style.display = "block");
            const qTrans = qCard.querySelector(".q-trans");
            if (qTrans) qTrans.style.display = "block";
            const scriptCardElement = qCard.querySelector(`#reveal-card-pr-${q.slide_index}`);
            if (scriptCardElement) {
                scriptCardElement.classList.remove("hidden");
                const revContent = scriptCardElement.querySelector(".reveal-content");
                if (revContent) revContent.classList.add("open");
                const svg = scriptCardElement.querySelector(".reveal-header svg");
                if (svg) svg.outerHTML = icons.chevronUp;
            }
            
            // Submit to Google Forms background
            const studentName = localStorage.getItem("studentName") || "Ẩn danh";
            submitToGoogleForm(studentName, `${section.title} - Câu ${currentIdx + 1}`, "Luyện tập (Câu)", isCorrect ? 1 : 0, 1);
            
            checkBtn.style.display = "none";
            nextBtn.style.display = "flex";
        });
        
        nextBtn.addEventListener("click", () => {
            state.quiz.currentIdx++;
            renderPracticeQuestions(questions, section);
        });
    }

    function renderPracticeQuestionsSummary(questions, section) {
        practiceContentAreaP4.innerHTML = "";
        
        const score = state.quiz.score;
        const total = questions.length;
        
        let msg = "";
        if (score === total) {
            msg = "QUÁ XUẤT SẮC! Bạn đã trả lời đúng toàn bộ câu hỏi. Hãy tiếp tục phát huy phong độ này nhé!";
            let count = 0;
            const interval = setInterval(() => {
                spawnConfetti(45, true); // Gold only
                count++;
                if (count > 5) clearInterval(interval);
            }, 400);
        } else if (score >= total * 0.7) {
            msg = "RẤT TỐT! Kỹ năng nghe của bạn khá vững vàng. Hãy xem lại các câu sai để rút kinh nghiệm nhé.";
            spawnConfetti(50);
        } else {
            msg = "CỐ GẮNG LÊN! Bạn cần luyện tập thêm. Hãy dành thời gian xem lại transcript và từ vựng của dạng bài này.";
        }
        
        const summaryCard = document.createElement("div");
        summaryCard.className = "quiz-summary-card";
        summaryCard.style.textAlign = "center";
        summaryCard.style.padding = "48px 40px";
        summaryCard.style.border = "1px solid var(--border)";
        summaryCard.style.background = "rgba(255, 255, 255, 0.015)";
        
        summaryCard.innerHTML = `
            <div style="font-size: 3.5rem; color: var(--color-gold); margin-bottom: 20px;">🏆</div>
            <h3 style="font-size: 1.6rem; margin-bottom: 12px; font-weight: 800; text-transform: uppercase;">KẾT QUẢ BÀI TẬP</h3>
            <div style="font-size: 2.8rem; font-weight: 800; color: var(--color-blue); margin-bottom: 16px;">
                ${score} / ${total}
            </div>
            <p style="color: var(--text-muted); font-size: 1.05rem; margin-bottom: 36px; line-height: 1.7; max-width: 500px; margin-left: auto; margin-right: auto;">${msg}</p>
            <div style="display: flex; gap: 16px; justify-content: center; flex-wrap: wrap;">
                <button class="btn btn-primary" id="btn-quiz-retry" style="padding: 12px 24px; font-weight: 700;">LÀM LẠI BÀI TẬP</button>
                <button class="btn btn-secondary" id="btn-quiz-review" style="padding: 12px 24px; font-weight: 700;">XEM LẠI ĐÁP ÁN</button>
            </div>
        `;
        
        practiceContentAreaP4.appendChild(summaryCard);
        
        document.getElementById("btn-quiz-retry").addEventListener("click", () => {
            state.quiz = {
                sectionId: section.id,
                questions: questions,
                currentIdx: 0,
                score: 0,
                reviewMode: false,
                answers: {}
            };
            // Clear progress
            questions.forEach(q => {
                delete state.answeredQuestions[q.slide_index];
            });
            updateRouteProgress();
            try {
                localStorage.setItem("toeic_answered_questions", JSON.stringify(state.answeredQuestions));
            } catch (e) {}
            
            renderPracticeQuestions(questions, section);
        });
        
        document.getElementById("btn-quiz-review").addEventListener("click", () => {
            state.quiz.reviewMode = true;
            renderPracticeQuestions(questions, section);
        });
    }

    function renderPracticeQuestionsReview(questions, section) {
        practiceContentAreaP4.innerHTML = "";
        
        // Review Header
        const reviewHeader = document.createElement("div");
        reviewHeader.className = "quiz-progress-header";
        reviewHeader.style.display = "flex";
        reviewHeader.style.justifyContent = "space-between";
        reviewHeader.style.alignItems = "center";
        reviewHeader.style.marginBottom = "24px";
        reviewHeader.style.padding = "14px 20px";
        reviewHeader.style.background = "rgba(255, 255, 255, 0.015)";
        reviewHeader.style.border = "1px solid var(--border)";
        
        const reviewTitle = document.createElement("span");
        reviewTitle.style.fontWeight = "700";
        reviewTitle.style.fontSize = "0.9rem";
        reviewTitle.textContent = "XEM LẠI ĐÁP ÁN & TRANSCRIPT";
        
        const backBtn = document.createElement("button");
        backBtn.className = "mini-btn";
        backBtn.style.padding = "6px 12px";
        backBtn.textContent = "QUAY LẠI TỔNG KẾT";
        backBtn.style.borderRadius = "0px !important";
        backBtn.addEventListener("click", () => {
            state.quiz.currentIdx = questions.length; // triggers summary view
            renderPracticeQuestions(questions, section);
        });
        
        reviewHeader.appendChild(reviewTitle);
        reviewHeader.appendChild(backBtn);
        practiceContentAreaP4.appendChild(reviewHeader);

        // List all questions
        questions.forEach((q, idx) => {
            const wrapper = document.createElement("div");
            wrapper.className = "question-wrapper-group";
            wrapper.style.marginBottom = "28px";
            
            const audioDiv = document.createElement("div");
            wrapper.appendChild(audioDiv);
            createAudioPlayer(q.audio, audioDiv);
            
            const qCard = document.createElement("div");
            qCard.className = "question-block";
            qCard.style.padding = "24px";
            
            const userAnswer = state.quiz.answers[q.slide_index];
            const choicesHtml = renderChoicesHtml(q, true, userAnswer);
            
            let badgeText = userAnswer === q.answer ? 
                `<span style="color: var(--success); margin-left: 10px; font-size: 0.9rem; font-weight: 700;">✔️ ĐÚNG</span>` : 
                `<span style="color: var(--danger); margin-left: 10px; font-size: 0.85rem; font-weight: 700;">❌ SAI (Chọn ${userAnswer || "Trống"})</span>`;
            
            const questionTextHtml = renderQuestionTextHtmlP4(q, `rev-q-${q.slide_index}`, `<strong>QUESTION ${idx + 1}:</strong> `);
            
            let explanationHtml = "";
            if (q.explanation) {
                explanationHtml = `
                    <div class="explanation-box" style="margin-bottom: 16px; padding: 14px 18px; border: 1px solid var(--border); border-left: 4px solid var(--color-blue); background: rgba(59, 130, 246, 0.015);">
                        <h5 style="color: var(--color-blue); margin: 0 0 10px 0; font-size: 0.98rem; font-weight: 700; text-transform: uppercase; letter-spacing: 0.02em;">
                            GIẢI THÍCH ĐÁP ÁN:
                        </h5>
                        <div class="explanation-body" style="font-size: 0.98rem; line-height: 1.65; color: var(--text-main);">
                            ${q.explanation}
                        </div>
                    </div>
                `;
            }
            const transcriptHtml = renderTranscriptHtml(q.transcript, q.vietnamese_transcript, q.audio);
            
            qCard.innerHTML = `
                <div style="display:flex; align-items:center; justify-content:space-between; flex-wrap:wrap; gap:10px; margin-bottom: 10px; width:100%;">
                    <div style="flex:1;">${questionTextHtml}</div>
                    <div>${badgeText}</div>
                </div>
                <div class="choices-stack" style="margin-top: 16px;">
                    ${choicesHtml}
                </div>
                ${renderScriptCardHtml(`rev-${q.slide_index}`, transcriptHtml, explanationHtml)}
            `;
            
            wrapper.appendChild(qCard);
            practiceContentAreaP4.appendChild(wrapper);
            
            const revCard = qCard.querySelector(`.reveal-script-card`);
            if (revCard) revCard.classList.remove("hidden");
            hookScriptCardToggler(`rev-${q.slide_index}`);
        });
    }

    // E. PRACTICE SETS (FOR TOPICS)
    function renderPracticeSetsP4(sets, section) {
        if (!sets || sets.length === 0) {
            practiceContentAreaP4.innerHTML = "<p style='color: var(--text-muted); font-weight: 700;'>Bài tập đang được cập nhật.</p>";
            return;
        }

        // Initialize set quiz state if needed
        if (!state.setQuiz.sets || state.setQuiz.sectionId !== section.id) {
            state.setQuiz = {
                sectionId: section.id,
                sets: sets,
                currentIdx: 0,
                completedSets: {}, // set_index -> score
                reviewMode: false,
                answers: {}
            };
        }

        if (state.setQuiz.reviewMode) {
            renderPracticeSetsReviewP4(sets, section);
            return;
        }

        const currentIdx = state.setQuiz.currentIdx;
        
        if (currentIdx >= sets.length) {
            renderPracticeSetsSummaryP4(sets, section);
            return;
        }

        const set = sets[currentIdx];
        practiceContentAreaP4.innerHTML = "";
        practiceContentAreaP4.style.maxWidth = "1000px";
        practiceContentAreaP4.style.margin = "0 auto";

        // Progress Header
        const progressHeader = document.createElement("div");
        progressHeader.className = "quiz-progress-header";
        progressHeader.style.display = "flex";
        progressHeader.style.justifyContent = "space-between";
        progressHeader.style.alignItems = "center";
        progressHeader.style.marginBottom = "20px";
        progressHeader.style.padding = "14px 20px";
        progressHeader.style.background = "rgba(255, 255, 255, 0.015)";
        progressHeader.style.border = "1px solid var(--border)";
        
        const progressText = document.createElement("span");
        progressText.style.fontWeight = "700";
        progressText.style.fontSize = "0.9rem";
        progressText.textContent = `ĐOẠN HỘI THOẠI ${currentIdx + 1} / ${sets.length}`;
        
        const completedCount = Object.keys(state.setQuiz.completedSets).length;
        const progressScore = document.createElement("span");
        progressScore.style.fontWeight = "800";
        progressScore.style.fontSize = "0.95rem";
        progressScore.style.color = "var(--color-blue)";
        progressScore.textContent = `HOÀN THÀNH: ${completedCount} / ${sets.length}`;
        
        progressHeader.appendChild(progressText);
        progressHeader.appendChild(progressScore);
        practiceContentAreaP4.appendChild(progressHeader);

        // Navigator Row
        const navigatorRow = document.createElement("div");
        navigatorRow.className = "quiz-navigator-row";
        navigatorRow.style.display = "flex";
        navigatorRow.style.flexWrap = "wrap";
        navigatorRow.style.gap = "8px";
        navigatorRow.style.marginBottom = "20px";
        navigatorRow.style.justifyContent = "center";
        
        sets.forEach((s, idx) => {
            const navBtn = document.createElement("button");
            navBtn.style.padding = "8px 14px";
            navBtn.style.fontSize = "0.85rem";
            navBtn.style.fontWeight = "700";
            navBtn.style.border = "1px solid var(--border)";
            navBtn.style.cursor = "pointer";
            navBtn.style.minWidth = "36px";
            navBtn.style.borderRadius = "0px";
            navBtn.style.transition = "all 0.2s ease";
            
            navBtn.textContent = idx + 1;
            
            const isCompleted = state.setQuiz.completedSets[s.set_index] !== undefined;
            
            if (idx === currentIdx) {
                navBtn.style.background = "var(--color-blue)";
                navBtn.style.color = "white";
                navBtn.style.borderColor = "var(--color-blue)";
            } else if (isCompleted) {
                navBtn.style.background = "rgba(16, 185, 129, 0.15)";
                navBtn.style.color = "#10b981";
                navBtn.style.borderColor = "#10b981";
            } else {
                navBtn.style.background = "transparent";
                navBtn.style.color = "var(--text-main)";
            }
            
            navBtn.addEventListener("click", () => {
                state.setQuiz.currentIdx = idx;
                renderPracticeSetsP4(sets, section);
            });
            
            navigatorRow.appendChild(navBtn);
        });
        
        practiceContentAreaP4.appendChild(navigatorRow);

        // Set Card Wrapper
        const setWrapper = document.createElement("div");
        setWrapper.className = "practice-set-card";
        setWrapper.style.padding = "24px";
        setWrapper.style.border = "1px solid var(--border)";
        setWrapper.style.background = "rgba(255, 255, 255, 0.01)";
        
        const setHeader = document.createElement("h3");
        setHeader.style.fontSize = "1.1rem";
        setHeader.style.marginBottom = "16px";
        setHeader.style.fontWeight = "800";
        setHeader.textContent = `LUYỆN TẬP ĐOẠN HỘI THOẠI ${set.set_index}`;
        setWrapper.appendChild(setHeader);
        
        const audioDiv = document.createElement("div");
        setWrapper.appendChild(audioDiv);
        createAudioPlayer(set.audio, audioDiv);
        
        if (set.image) {
            const imgDiv = document.createElement("div");
            imgDiv.style.textAlign = "center";
            imgDiv.style.marginTop = "20px";
            imgDiv.style.marginBottom = "20px";
            const imgSrc = set.image.startsWith("http") || set.image.startsWith("data/") || set.image.startsWith("media/")
                ? set.image
                : `data/graphics/part04/${set.image}`;
            imgDiv.innerHTML = `<img src="${imgSrc}" alt="Graphic for Set ${set.set_index}" style="max-width: 100%; max-height: 420px; object-fit: contain; border-radius: 10px; border: 1.5px solid var(--border); box-shadow: 0 4px 16px rgba(0,0,0,0.08); background: #ffffff; padding: 6px;">`;
            setWrapper.appendChild(imgDiv);
        }
        
        const qListDiv = document.createElement("div");
        setWrapper.appendChild(qListDiv);
        
        const userSelections = {};
        const setAlreadySubmitted = state.setQuiz.completedSets[set.set_index] !== undefined;

        set.questions.forEach(q => {
            const qCard = document.createElement("div");
            qCard.className = "question-block";
            qCard.style.padding = "20px";
            qCard.style.marginTop = "16px";
            
            const savedAns = state.setQuiz.answers[q.slide_index];
            const choicesHtml = renderChoicesHtml(q, setAlreadySubmitted, savedAns);
            const questionTextHtml = renderQuestionTextHtmlP4(q, `set-q-${q.slide_index}`, `<strong>QUESTION ${q.id}:</strong> `);
            
            qCard.innerHTML = `
                ${questionTextHtml}
                <div class="choices-stack" style="margin-top: 12px;">
                    ${choicesHtml}
                </div>
            `;
            
            qListDiv.appendChild(qCard);
            
            if (!setAlreadySubmitted) {
                const options = qCard.querySelectorAll(".choice-option");
                options.forEach(opt => {
                    opt.addEventListener("click", () => {
                        // Toggle option translation inline on click
                        const t = opt.querySelector(".c-trans");
                        if (t) t.style.display = t.style.display === "block" ? "none" : "block";
                        
                        const key = opt.getAttribute("data-key");
                        userSelections[q.slide_index] = key;
                        state.setQuiz.answers[q.slide_index] = key;
                        
                        options.forEach(o => o.classList.remove("selected"));
                        opt.classList.add("selected");
                        
                        // Enable submit button only if all questions answered
                        let allSelected = true;
                        set.questions.forEach(qi => {
                            if (!userSelections[qi.slide_index]) {
                                allSelected = false;
                            }
                        });
                        
                        if (allSelected) {
                            submitBtn.disabled = false;
                        }
                    });
                });
            }
        });
        
        const submitRow = document.createElement("div");
        submitRow.className = "submit-row";
        submitRow.style.marginTop = "24px";
        submitRow.style.display = "flex";
        submitRow.style.justifyContent = "space-between";
        submitRow.style.alignItems = "center";
        submitRow.style.gap = "12px";
        
        // Left Column: Quay lại button
        const leftCol = document.createElement("div");
        leftCol.style.flex = "1";
        leftCol.style.textAlign = "left";
        if (currentIdx > 0) {
            const prevBtn = document.createElement("button");
            prevBtn.className = "action-btn btn-secondary";
            prevBtn.style.padding = "12px 20px";
            prevBtn.style.background = "transparent";
            prevBtn.style.border = "1px solid var(--border)";
            prevBtn.style.color = "var(--text-main)";
            prevBtn.style.cursor = "pointer";
            prevBtn.style.borderRadius = "0px";
            prevBtn.innerHTML = `&larr; QUAY LẠI`;
            prevBtn.addEventListener("click", () => {
                state.setQuiz.currentIdx--;
                renderPracticeSetsP4(sets, section);
            });
            leftCol.appendChild(prevBtn);
        }
        submitRow.appendChild(leftCol);
        
        // Center Column: Submit button or result score
        const centerCol = document.createElement("div");
        centerCol.style.flex = "2";
        centerCol.style.display = "flex";
        centerCol.style.justifyContent = "center";
        centerCol.style.alignItems = "center";
        centerCol.style.gap = "16px";
        
        const scoreSpan = document.createElement("span");
        scoreSpan.className = "score-display";
        scoreSpan.style.fontWeight = "800";
        scoreSpan.style.fontSize = "1.05rem";
        scoreSpan.style.color = "var(--color-blue)";
        
        const submitBtn = document.createElement("button");
        submitBtn.className = "action-btn btn-primary";
        submitBtn.style.padding = "12px 24px";
        submitBtn.textContent = "NỘP BÀI TRẢ LỜI";
        submitBtn.disabled = true;
        submitBtn.style.borderRadius = "0px !important";
        
        if (setAlreadySubmitted) {
            const score = state.setQuiz.completedSets[set.set_index];
            scoreSpan.textContent = `Kết quả: ${score} / ${set.questions.length} câu đúng`;
        }
        
        centerCol.appendChild(scoreSpan);
        if (!setAlreadySubmitted) {
            centerCol.appendChild(submitBtn);
        }
        submitRow.appendChild(centerCol);
        
        // Right Column: Next / Skip buttons
        const rightCol = document.createElement("div");
        rightCol.style.flex = "1";
        rightCol.style.textAlign = "right";
        
        const nextBtn = document.createElement("button");
        nextBtn.className = "action-btn btn-primary";
        nextBtn.style.padding = "12px 24px";
        nextBtn.innerHTML = `ĐOẠN TIẾP THEO &rarr;`;
        nextBtn.style.borderRadius = "0px !important";
        nextBtn.style.display = "none";
        
        const skipBtn = document.createElement("button");
        skipBtn.className = "action-btn btn-secondary";
        skipBtn.style.padding = "12px 20px";
        skipBtn.style.background = "transparent";
        skipBtn.style.border = "1px solid var(--border)";
        skipBtn.style.color = "var(--text-muted)";
        skipBtn.style.cursor = "pointer";
        skipBtn.style.borderRadius = "0px";
        skipBtn.innerHTML = `BỎ QUA &rarr;`;
        skipBtn.style.display = "none";
        
        skipBtn.addEventListener("click", () => {
            state.setQuiz.currentIdx++;
            renderPracticeSetsP4(sets, section);
        });
        
        if (currentIdx < sets.length - 1) {
            rightCol.appendChild(nextBtn);
            rightCol.appendChild(skipBtn);
            
            if (setAlreadySubmitted) {
                nextBtn.style.display = "flex";
            } else {
                skipBtn.style.display = "flex";
            }
        }
        
        submitRow.appendChild(rightCol);
        setWrapper.appendChild(submitRow);
        
        // Transcript & Explanations Card
        let explanationHtml = "";
        set.questions.forEach(sq => {
            if (sq.explanation) {
                explanationHtml += `
                    <div class="explanation-box" style="margin-bottom: 16px; padding: 14px 18px; border: 1px solid var(--border); border-left: 4px solid var(--color-blue); background: rgba(59, 130, 246, 0.015);">
                        <h5 style="color: var(--color-blue); margin: 0 0 10px 0; font-size: 0.98rem; font-weight: 700; text-transform: uppercase; letter-spacing: 0.02em;">
                            Giải thích QUESTION ${sq.id}:
                        </h5>
                        <div class="explanation-body" style="font-size: 0.98rem; line-height: 1.65; color: var(--text-main);">
                            ${sq.explanation}
                        </div>
                    </div>
                `;
            }
        });
        
        const transcriptHtml = renderTranscriptHtml(set.transcript, set.vietnamese_transcript, set.audio);
        const scriptCard = document.createElement("div");
        scriptCard.innerHTML = renderScriptCardHtml(`set-${set.set_index}`, transcriptHtml, explanationHtml);
        const innerScriptCard = scriptCard.firstElementChild;
        if (!setAlreadySubmitted) {
            innerScriptCard.classList.add("hidden");
        }
        
        setWrapper.appendChild(innerScriptCard);
        hookScriptCardToggler(`set-${set.set_index}`);
        
        const submitHandler = () => {
            const numQs = set.questions.length;
            let correctCount = 0;
            
            set.questions.forEach(q => {
                const userVal = userSelections[q.slide_index];
                const correctVal = q.answer;
                
                const qOptions = qListDiv.querySelectorAll(`.choice-option[data-q-slide="${q.slide_index}"]`);
                qOptions.forEach(o => {
                    const oKey = o.getAttribute("data-key");
                    o.classList.remove("correct", "selected");
                    o.classList.add("checked-done");
                    
                    if (oKey === correctVal) {
                        o.classList.add("correct");
                    } else if (oKey === userVal) {
                        o.classList.add("incorrect");
                    }
                    const t = o.querySelector(".c-trans");
                    if (t) t.style.display = "block";
                });
                
                if (userVal === correctVal) {
                    correctCount++;
                }
                
                markQuestionAnswered(q.slide_index);
            });
            
            state.setQuiz.completedSets[set.set_index] = correctCount;
            
            scoreSpan.textContent = `Kết quả: ${correctCount} / ${numQs} câu đúng`;
            submitBtn.style.display = "none";
            if (currentIdx < sets.length - 1) {
                skipBtn.style.display = "none";
                nextBtn.style.display = "flex";
            }
            innerScriptCard.classList.remove("hidden");
            const revContent = innerScriptCard.querySelector(".reveal-content");
            if (revContent) revContent.classList.add("open");
            const svg = innerScriptCard.querySelector(".reveal-header svg");
            if (svg) svg.outerHTML = icons.chevronUp;
            qListDiv.querySelectorAll(".q-trans").forEach(qt => qt.style.display = "block");
            
            // Show result modal
            modalScore.textContent = correctCount;
            modalTotal.textContent = `/${numQs}`;
            
            let msg = "";
            if (correctCount === numQs) {
                msg = "Tuyệt vời! Bạn đã xuất sắc trả lời đúng tất cả các câu hỏi. Hãy tiếp tục phát huy nhé!";
                SoundEffects.playCorrect();
                let count = 0;
                const interval = setInterval(() => {
                    spawnConfetti(40, true);
                    count++;
                    if (count > 5) clearInterval(interval);
                }, 450);
            } else if (correctCount >= 2) {
                msg = "Khá tốt! Bạn đã trả lời đúng phần lớn câu hỏi. Hãy xem lại transcript để củng cố câu sai nhé.";
                SoundEffects.playCorrect();
                spawnConfetti(50);
            } else {
                msg = "Cố gắng lên! Bạn cần luyện tập thêm. Hãy xem lại transcript và từ vựng để cải thiện kỹ năng nghe.";
                SoundEffects.playWrong();
            }
            modalMessage.textContent = msg;
            
            // Submit to Google Forms background
            const studentName = localStorage.getItem("studentName") || "Ẩn danh";
            submitToGoogleForm(studentName, section.title, `Luyện tập (Đoạn ${set.set_index})`, correctCount, numQs);
            
            modalReviewBtn.onclick = () => {
                resultModal.classList.add("hidden");
            };
            
            modalRetryBtn.onclick = () => {
                resultModal.classList.add("hidden");
                scoreSpan.textContent = "";
                submitBtn.style.display = "flex";
                submitBtn.disabled = true;
                nextBtn.style.display = "none";
                innerScriptCard.classList.add("hidden");
                
                delete state.setQuiz.completedSets[set.set_index];
                
                set.questions.forEach(q => {
                    delete userSelections[q.slide_index];
                    delete state.setQuiz.answers[q.slide_index];
                    delete state.answeredQuestions[q.slide_index];
                    
                    const qOptions = qListDiv.querySelectorAll(`.choice-option[data-q-slide="${q.slide_index}"]`);
                    qOptions.forEach(o => {
                        o.classList.remove("checked-done", "correct", "incorrect");
                        o.disabled = false;
                    });
                });
                
                updateRouteProgress();
            };
            
            resultModal.classList.remove("hidden");
        };
        
        submitBtn.addEventListener("click", submitHandler);
        
        nextBtn.addEventListener("click", () => {
            state.setQuiz.currentIdx++;
            renderPracticeSetsP4(sets, section);
        });
        
        practiceContentAreaP4.appendChild(setWrapper);
    }

    function renderPracticeSetsSummaryP4(sets, section) {
        practiceContentAreaP4.innerHTML = "";
        
        let totalScore = 0;
        let totalQs = 0;
        
        sets.forEach(set => {
            totalScore += state.setQuiz.completedSets[set.set_index] || 0;
            totalQs += set.questions.length;
        });
        
        let msg = "";
        if (totalScore === totalQs) {
            msg = "THẬT SỰ QUÁ ĐỈNH! Bạn đã hoàn thành xuất sắc toàn bộ các đoạn hội thoại với số điểm tối đa.";
            let count = 0;
            const interval = setInterval(() => {
                spawnConfetti(45, true);
                count++;
                if (count > 6) clearInterval(interval);
            }, 400);
        } else if (totalScore >= totalQs * 0.7) {
            msg = "CỰC KỲ TỐT! Kỹ năng nghe hiểu đoạn hội thoại dài của bạn rất ấn tượng. Hãy xem lại các lỗi nhỏ nhé.";
            spawnConfetti(55);
        } else {
            msg = "CỐ GẮNG LÊN! Luyện nghe đoạn hội thoại dài cần kiên trì. Hãy dành thời gian xem kỹ transcript và nghe lại nhiều lần.";
        }
        
        const summaryCard = document.createElement("div");
        summaryCard.className = "quiz-summary-card";
        summaryCard.style.textAlign = "center";
        summaryCard.style.padding = "48px 40px";
        summaryCard.style.border = "1px solid var(--border)";
        summaryCard.style.background = "rgba(255, 255, 255, 0.015)";
        
        summaryCard.innerHTML = `
            <div style="font-size: 3.5rem; color: var(--color-gold); margin-bottom: 20px;">🏆</div>
            <h3 style="font-size: 1.6rem; margin-bottom: 12px; font-weight: 800; text-transform: uppercase;">KẾT QUẢ CHỦ ĐỀ LUYỆN TẬP</h3>
            <div style="font-size: 2.8rem; font-weight: 800; color: var(--color-blue); margin-bottom: 16px;">
                ${totalScore} / ${totalQs}
            </div>
            <p style="color: var(--text-muted); font-size: 1.05rem; margin-bottom: 36px; line-height: 1.7; max-width: 500px; margin-left: auto; margin-right: auto;">${msg}</p>
            <div style="display: flex; gap: 16px; justify-content: center; flex-wrap: wrap;">
                <button class="btn btn-primary" id="btn-set-retry" style="padding: 12px 24px; font-weight: 700;">LÀM LẠI TOÀN BỘ</button>
                <button class="btn btn-secondary" id="btn-set-review" style="padding: 12px 24px; font-weight: 700;">XEM LẠI CÁC ĐÁP ÁN</button>
            </div>
        `;
        
        practiceContentAreaP4.appendChild(summaryCard);
        
        document.getElementById("btn-set-retry").addEventListener("click", () => {
            state.setQuiz = {
                sectionId: section.id,
                sets: sets,
                currentIdx: 0,
                completedSets: {},
                reviewMode: false,
                answers: {}
            };
            
            sets.forEach(set => {
                set.questions.forEach(q => {
                    delete state.answeredQuestions[q.slide_index];
                });
            });
            updateRouteProgress();
            try {
                localStorage.setItem("toeic_answered_questions", JSON.stringify(state.answeredQuestions));
            } catch (e) {}
            
            renderPracticeSetsP4(sets, section);
        });
        
        document.getElementById("btn-set-review").addEventListener("click", () => {
            state.setQuiz.reviewMode = true;
            renderPracticeSetsP4(sets, section);
        });
    }

    function renderPracticeSetsReviewP4(sets, section) {
        practiceContentAreaP4.innerHTML = "";
        practiceContentAreaP4.style.maxWidth = "1000px";
        practiceContentAreaP4.style.margin = "0 auto";
        
        const reviewHeader = document.createElement("div");
        reviewHeader.className = "quiz-progress-header";
        reviewHeader.style.display = "flex";
        reviewHeader.style.justifyContent = "space-between";
        reviewHeader.style.alignItems = "center";
        reviewHeader.style.marginBottom = "24px";
        reviewHeader.style.padding = "14px 20px";
        reviewHeader.style.background = "rgba(255, 255, 255, 0.015)";
        reviewHeader.style.border = "1px solid var(--border)";
        
        const reviewTitle = document.createElement("span");
        reviewTitle.style.fontWeight = "700";
        reviewTitle.style.fontSize = "0.9rem";
        reviewTitle.textContent = "XEM LẠI CÁC ĐOẠN HỘI THOẠI & TRANSCRIPTS";
        
        const backBtn = document.createElement("button");
        backBtn.className = "mini-btn";
        backBtn.style.padding = "6px 12px";
        backBtn.textContent = "QUAY LẠI TỔNG KẾT";
        backBtn.style.borderRadius = "0px !important";
        backBtn.addEventListener("click", () => {
            state.setQuiz.currentIdx = sets.length; // triggers summary
            renderPracticeSetsP4(sets, section);
        });
        
        reviewHeader.appendChild(reviewTitle);
        reviewHeader.appendChild(backBtn);
        practiceContentAreaP4.appendChild(reviewHeader);

        sets.forEach(set => {
            const setWrapper = document.createElement("div");
            setWrapper.className = "practice-set-card";
            setWrapper.style.padding = "24px";
            setWrapper.style.marginBottom = "28px";
            setWrapper.style.border = "1px solid var(--border)";
            setWrapper.style.background = "rgba(255, 255, 255, 0.01)";
            
            const setHeader = document.createElement("h3");
            setHeader.style.fontSize = "1.15rem";
            setHeader.style.marginBottom = "16px";
            setHeader.style.fontWeight = "800";
            setHeader.textContent = `ĐOẠN HỘI THOẠI ${set.set_index}`;
            setWrapper.appendChild(setHeader);
            
            const audioDiv = document.createElement("div");
            setWrapper.appendChild(audioDiv);
            createAudioPlayer(set.audio, audioDiv);
            
            if (set.image) {
                const imgDiv = document.createElement("div");
                imgDiv.style.textAlign = "center";
                imgDiv.style.marginTop = "20px";
                imgDiv.style.marginBottom = "20px";
                const imgSrc = set.image.startsWith("http") || set.image.startsWith("data/") || set.image.startsWith("media/")
                    ? set.image
                    : `data/graphics/part04/${set.image}`;
                imgDiv.innerHTML = `<img src="${imgSrc}" alt="Graphic for Set ${set.set_index}" style="max-width: 100%; max-height: 400px; object-fit: contain; border-radius: 8px; box-shadow: 0 4px 12px rgba(0,0,0,0.1);">`;
                setWrapper.appendChild(imgDiv);
            }
            
            const qListDiv = document.createElement("div");
            setWrapper.appendChild(qListDiv);
            
            set.questions.forEach(q => {
                const qCard = document.createElement("div");
                qCard.className = "question-block";
                qCard.style.padding = "20px";
                qCard.style.marginTop = "16px";
                
                const savedAns = state.setQuiz.answers[q.slide_index];
                const choicesHtml = renderChoicesHtml(q, true, savedAns);
                
                let badgeText = savedAns === q.answer ? 
                    `<span style="color: var(--success); margin-left: 10px; font-size: 0.85rem; font-weight: 700;">✔️ ĐÚNG</span>` : 
                    `<span style="color: var(--danger); margin-left: 10px; font-size: 0.85rem; font-weight: 700;">❌ SAI (Chọn ${savedAns || "Trống"})</span>`;
                
                const questionTextHtml = renderQuestionTextHtmlP4(q, `rev-set-q-${q.slide_index}`, `<strong>QUESTION ${q.id}:</strong> `);
                
                qCard.innerHTML = `
                    <div style="display:flex; align-items:center; justify-content:space-between; flex-wrap:wrap; gap:10px; margin-bottom: 10px; width:100%;">
                        <div style="flex:1;">${questionTextHtml}</div>
                        <div>${badgeText}</div>
                    </div>
                    <div class="choices-stack" style="margin-top: 12px;">
                        ${choicesHtml}
                    </div>
                `;
                qListDiv.appendChild(qCard);
            });
            
            let explanationHtml = "";
            set.questions.forEach(sq => {
                if (sq.explanation) {
                    explanationHtml += `
                        <div class="explanation-box" style="margin-bottom: 16px; padding: 14px 18px; border: 1px solid var(--border); border-left: 4px solid var(--color-blue); background: rgba(59, 130, 246, 0.015);">
                            <h5 style="color: var(--color-blue); margin: 0 0 10px 0; font-size: 0.98rem; font-weight: 700; text-transform: uppercase; letter-spacing: 0.02em;">
                                Giải thích QUESTION ${sq.id}:
                            </h5>
                            <div class="explanation-body" style="font-size: 0.98rem; line-height: 1.65; color: var(--text-main);">
                                ${sq.explanation}
                            </div>
                        </div>
                    `;
                }
            });
            
            const transcriptHtml = renderTranscriptHtml(set.transcript, set.vietnamese_transcript, set.audio);
            const scriptCard = document.createElement("div");
            scriptCard.innerHTML = renderScriptCardHtml(`revset-${set.set_index}`, transcriptHtml, explanationHtml);
            const innerScriptCard = scriptCard.firstElementChild;
            innerScriptCard.classList.remove("hidden");
            
            setWrapper.appendChild(innerScriptCard);
            hookScriptCardToggler(`revset-${set.set_index}`);
            
            practiceContentAreaP4.appendChild(setWrapper);
        });
    }

    /* -------------------------------------------------------------
       7. LIGHT / DARK THEME TOGGLE
       ------------------------------------------------------------- */
    const savedTheme = localStorage.getItem("theme") || "dark";
    

    function setTheme(theme) {
        if (theme === "light") {
            document.body.classList.remove("dark-mode");
            document.body.classList.add("light-mode");
            themeIcon.innerHTML = `<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"/></svg>`;
            themeText.textContent = "TẮT ĐÈN";
            localStorage.setItem("theme", "light");
        } else {
            document.body.classList.add("dark-mode");
            document.body.classList.remove("light-mode");
            themeIcon.innerHTML = `<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/></svg>`;
            themeText.textContent = "BẬT ĐÈN";
            localStorage.setItem("theme", "dark");
        }
    }
    
    setTheme(savedTheme);
    
    themeToggleBtn.addEventListener("click", () => {
        if (document.body.classList.contains("dark-mode")) {
            setTheme("light");
        } else {
            setTheme("dark");
        }
    });

    /* -------------------------------------------------------------
       8. NAME & CLASS ENTRY SCREEN OVERLAY
       ------------------------------------------------------------- */
    const ALLOWED_STUDENT_CLASSES = ["TOEIC", "TOEIC2026"];
    const nameEntryOverlay = document.getElementById("nameEntryOverlay");
    const studentNameInput = document.getElementById("studentNameInput");
    const nameInputError = document.getElementById("nameInputError");
    const studentClassInput = document.getElementById("studentClassInput");
    const classInputError = document.getElementById("classInputError");
    const startLearningBtn = document.getElementById("startLearningBtn");
    const sidebarProfileBox = document.getElementById("sidebarProfileBox");
    const sidebarStudentRole = document.getElementById("sidebarStudentRole");
    const sidebarStudentName = document.getElementById("sidebarStudentName");
    const profileAvatar = document.getElementById("profileAvatar");
    const changeNameBtn = document.getElementById("changeNameBtn");
    const resetProgressBtn = document.getElementById("resetProgressBtn");

    function validateClassCodeForRole(role, rawClass) {
        const cls = String(rawClass || "").replace(/\s+/g, "").trim().toUpperCase();
        if (!cls) return { ok: false, classCode: "", error: "Vui lòng nhập mã lớp học!" };
        if (role && role.type === "teacher" && cls === "GV") {
            return { ok: true, classCode: "GV", error: "" };
        }
        if (role && role.type !== "teacher" && ALLOWED_STUDENT_CLASSES.includes(cls)) {
            return { ok: true, classCode: cls, error: "" };
        }
        return { ok: false, classCode: cls, error: "Mã lớp không đúng! Vui lòng kiểm tra và nhập đúng mã lớp Miss Nguyệt đã cấp." };
    }

    function logStudentEntry(name) {
        if (!name) return;
        if (sessionStorage.getItem("loggedSession")) return;
        
        const formUrl = "https://docs.google.com/forms/d/e/1FAIpQLScMDz61SBJEcmXRUNwSZQVG0sr0dJFktmScdo0o4pfFL5yKNQ/formResponse";
        const formData = new URLSearchParams();
        formData.append("entry.388968236", name);
        
        fetch(formUrl, {
            method: "POST",
            mode: "no-cors",
            headers: {
                "Content-Type": "application/x-www-form-urlencoded"
            },
            body: formData.toString()
        }).then(() => {
            sessionStorage.setItem("loggedSession", "true");
        }).catch(err => {
            console.warn("Google Form logging failed:", err);
            sessionStorage.setItem("loggedSession", "true");
        });
    }

    function checkStudentName() {
        const name = localStorage.getItem("studentName");
        const cls = localStorage.getItem("studentClass");
        const role = getStudentRole(name);
        const classCheck = role ? validateClassCodeForRole(role, cls) : { ok: false };
        if (!name || !role || !classCheck.ok) {
            localStorage.removeItem("studentName");
            localStorage.removeItem("studentClass");
            nameEntryOverlay.style.display = "flex";
            nameEntryOverlay.style.opacity = "1";
            sidebarProfileBox.style.display = "none";
        } else {
            nameEntryOverlay.style.display = "none";
            sidebarProfileBox.style.display = "flex";
            sidebarStudentName.textContent = (role.displayName || name).toUpperCase();
            if (sidebarStudentRole) {
                sidebarStudentRole.textContent = role.type === "teacher" ? "Giáo viên • GV" : `Học viên • ${classCheck.classCode}`;
            }
            profileAvatar.innerHTML = '<svg viewBox="0 0 448 512" width="16" height="16" fill="currentColor" aria-hidden="true"><path d="M219.3 .5c3.1-.6 6.3-.6 9.4 0l200 40C439.9 42.7 448 52.6 448 64s-8.1 21.3-19.3 23.5L352 102.9V160c0 70.7-57.3 128-128 128s-128-57.3-128-128V102.9L48 93.3v65.1l15.7 78.4c.9 4.7-.3 9.6-3.3 13.3s-7.6 5.9-12.4 5.9H16c-4.8 0-9.3-2.1-12.4-5.9s-4.3-8.6-3.3-13.3L16 158.4V86.6C6.5 83.3 0 74.3 0 64C0 52.6 8.1 42.7 19.3 40.5l200-40zM111.9 327.7c10.5-3.4 21.8 .4 29.4 8.5l71 75.5c6.3 6.7 17 6.7 23.3 0l71-75.5c7.6-8.1 18.9-11.9 29.4-8.5C401 348.6 448 409.4 448 481.3c0 17-13.8 30.7-30.7 30.7H30.7C13.8 512 0 498.2 0 481.3c0-71.9 47-132.7 111.9-153.6z"/></svg>';
            if (role.type !== "teacher") logStudentEntry(role.displayName || name);
        }
        if (typeof refreshAccessUI === 'function') refreshAccessUI();
    }

    startLearningBtn.addEventListener("click", () => {
        const rawName = studentNameInput.value.trim();
        if (!rawName) {
            nameInputError.textContent = "Họ và tên không được để trống!";
            nameInputError.style.display = "block";
            studentNameInput.classList.add("shake");
            setTimeout(() => {
                studentNameInput.classList.remove("shake");
            }, 400);
            studentNameInput.focus();
            return;
        }

        const role = getStudentRole(rawName);
        if (!role) {
            nameInputError.textContent = "Hệ thống hiện tại dành cho học viên (Lương Thị Yến Nhi, Nguyễn Hoàng Caty, Phạm Thị Thu Trang) và Giáo viên (PTMN). Vui lòng nhập đúng họ tên hoặc tên đăng nhập!";
            nameInputError.style.display = "block";
            studentNameInput.classList.add("shake");
            setTimeout(() => {
                studentNameInput.classList.remove("shake");
            }, 400);
            studentNameInput.focus();
            return;
        }
        nameInputError.style.display = "none";

        const classCheck = validateClassCodeForRole(role, studentClassInput ? studentClassInput.value : "");
        if (!classCheck.ok) {
            if (classInputError) {
                classInputError.textContent = classCheck.error;
                classInputError.style.display = "block";
            }
            if (studentClassInput) {
                studentClassInput.classList.add("shake");
                setTimeout(() => {
                    studentClassInput.classList.remove("shake");
                }, 400);
                studentClassInput.focus();
            }
            return;
        }

        const studentName = role.displayName || rawName;
        const oldName = localStorage.getItem("studentName");
        if (oldName !== studentName) {
            sessionStorage.removeItem("loggedSession");
        }
        localStorage.setItem("studentName", studentName);
        localStorage.setItem("studentClass", classCheck.classCode);
        try {
            sessionStorage.setItem("studentName", studentName);
            sessionStorage.setItem("studentClass", classCheck.classCode);
        } catch (_) {}
        if (classInputError) classInputError.style.display = "none";
        nameEntryOverlay.style.opacity = "0";
        setTimeout(() => {
            nameEntryOverlay.style.display = "none";
        }, 500);

        sidebarProfileBox.style.display = "flex";
        sidebarStudentName.textContent = studentName.toUpperCase();
        if (sidebarStudentRole) {
            sidebarStudentRole.textContent = role.type === "teacher" ? "Giáo viên • GV" : `Học viên • ${classCheck.classCode}`;
        }
        profileAvatar.innerHTML = '<svg viewBox="0 0 448 512" width="16" height="16" fill="currentColor" aria-hidden="true"><path d="M219.3 .5c3.1-.6 6.3-.6 9.4 0l200 40C439.9 42.7 448 52.6 448 64s-8.1 21.3-19.3 23.5L352 102.9V160c0 70.7-57.3 128-128 128s-128-57.3-128-128V102.9L48 93.3v65.1l15.7 78.4c.9 4.7-.3 9.6-3.3 13.3s-7.6 5.9-12.4 5.9H16c-4.8 0-9.3-2.1-12.4-5.9s-4.3-8.6-3.3-13.3L16 158.4V86.6C6.5 83.3 0 74.3 0 64C0 52.6 8.1 42.7 19.3 40.5l200-40zM111.9 327.7c10.5-3.4 21.8 .4 29.4 8.5l71 75.5c6.3 6.7 17 6.7 23.3 0l71-75.5c7.6-8.1 18.9-11.9 29.4-8.5C401 348.6 448 409.4 448 481.3c0 17-13.8 30.7-30.7 30.7H30.7C13.8 512 0 498.2 0 481.3c0-71.9 47-132.7 111.9-153.6z"/></svg>';
        if (role.type !== "teacher") logStudentEntry(studentName);

        // Automatically recognize teacher login
        if (role.type === "teacher") {
            window.isUnlocked = true;
            sessionStorage.setItem("portal_unlocked_v2", "true");
        }

        // Refresh UI permissions across sidebar & dashboard
        if (typeof refreshAccessUI === 'function') refreshAccessUI();

        // Guide student on login
        if (role.type === "thu_trang" || role.type === "yen_nhi" || role.type === "caty") {
            if (state.activeView === "home") {
                switchView("home");
            }
        }
    });

    studentNameInput.addEventListener("keydown", (e) => {
        if (e.key === "Enter") {
            if (studentClassInput && !studentClassInput.value.trim()) {
                studentClassInput.focus();
            } else {
                startLearningBtn.click();
            }
        }
    });

    studentNameInput.addEventListener("input", () => {
        if (studentNameInput.value.trim()) nameInputError.style.display = "none";
    });

    if (studentClassInput) {
        studentClassInput.addEventListener("keydown", (e) => {
            if (e.key === "Enter") {
                startLearningBtn.click();
            }
        });
        studentClassInput.addEventListener("input", () => {
            if (classInputError) classInputError.style.display = "none";
        });
    }

    changeNameBtn.addEventListener("click", () => {
        if (typeof refreshAccessUI === 'function') refreshAccessUI();
        const currentName = localStorage.getItem("studentName") || "";
        const currentClass = localStorage.getItem("studentClass") || "";
        studentNameInput.value = currentName;
        if (studentClassInput) studentClassInput.value = currentClass;
        nameInputError.style.display = "none";
        if (classInputError) classInputError.style.display = "none";
        nameEntryOverlay.style.display = "flex";
        setTimeout(() => {
            nameEntryOverlay.style.opacity = "1";
        }, 10);
        studentNameInput.focus();
    });

    // --- Listening Progress Backup (Export / Import) ---
    function collectListeningBackup() {
        const p1Vocab = {};
        const p2Temp = {};
        let p3Vocab = [];
        try {
            p3Vocab = JSON.parse(localStorage.getItem("p3_trabai_learned_ids") || "[]");
            if (!Array.isArray(p3Vocab)) p3Vocab = [];
        } catch (_) { p3Vocab = []; }

        try {
            for (let i = 0; i < localStorage.length; i++) {
                const k = localStorage.key(i);
                if (!k) continue;
                if (k === "p1_trabai_learned_ids" || k.startsWith("p1_trabai_learned_ids_")) {
                    try { p1Vocab[k] = JSON.parse(localStorage.getItem(k) || "[]"); } catch (_) {}
                } else if (k.startsWith("p2_temp_answers_")) {
                    try { p2Temp[k] = JSON.parse(localStorage.getItem(k) || "{}"); } catch (_) {}
                }
            }
        } catch (_) {}

        let flowerGarden = null;
        try {
            const rawG = localStorage.getItem("flower_garden_data_v1") || localStorage.getItem("flower_garden_toeic_v1");
            if (rawG) flowerGarden = JSON.parse(rawG);
        } catch (_) {}

        return {
            system: "TOEIC_LISTENING_MASTERCLASS",
            version: "2026.1",
            studentName: localStorage.getItem("studentName") || "HocVien",
            studentClass: localStorage.getItem("studentClass") || "",
            lastSaved: new Date().toISOString(),
            answeredQuestions: Object.assign({}, state.answeredQuestions),
            p1Vocab: p1Vocab,
            p3Vocab: p3Vocab,
            p2Temp: p2Temp,
            flowerGarden: flowerGarden
        };
    }

    function updateListeningBackupUI() {
        const data = collectListeningBackup();
        const ansCount = Object.keys(data.answeredQuestions || {}).length;
        const pct = Math.min(100, Math.floor((ansCount / TOTAL_QUESTIONS_COUNT) * 100));
        const vocabSet = new Set(data.p3Vocab || []);
        Object.values(data.p1Vocab || {}).forEach(arr => {
            if (Array.isArray(arr)) arr.forEach(id => vocabSet.add("p1:" + id));
        });
        const p2Count = Object.values(data.p2Temp || {}).filter(obj => obj && Object.keys(obj).length > 0).length;

        const elName = document.getElementById("lsBackupStudentName");
        const elPct = document.getElementById("lsStatAnswered");
        const elSub = document.getElementById("lsStatAnsweredSub");
        const elVocab = document.getElementById("lsStatVocab");
        const elP2 = document.getElementById("lsStatP2Drafts");
        if (elName) elName.textContent = localStorage.getItem("studentName") || "Học viên";
        if (elPct) elPct.textContent = `${pct}%`;
        if (elSub) elSub.textContent = `${ansCount}/${TOTAL_QUESTIONS_COUNT} câu đã làm`;
        if (elVocab) elVocab.textContent = vocabSet.size;
        if (elP2) elP2.textContent = p2Count;
    }

    function applyRestoredListeningBackup(parsed) {
        if (!parsed || typeof parsed !== "object" || (!parsed.answeredQuestions && !parsed.p1Vocab && !parsed.p3Vocab && !parsed.p2Temp)) {
            alert("⚠️ Dữ liệu sao lưu TOEIC Listening không hợp lệ!");
            return;
        }
        const ansObj = parsed.answeredQuestions && typeof parsed.answeredQuestions === "object" ? parsed.answeredQuestions : {};
        const ansCount = Object.keys(ansObj).length;
        if (!confirm(`XÁC NHẬN KHÔI PHỤC TIẾN ĐỘ TOEIC LISTENING:\n\n• Học viên: ${parsed.studentName || "Học viên"}\n• Số câu lộ trình: ${ansCount} câu\n\nNạp dữ liệu này vào trình duyệt?`)) {
            return;
        }
        state.answeredQuestions = Object.assign({}, ansObj);
        try {
            localStorage.setItem("toeic_answered_questions", JSON.stringify(state.answeredQuestions));
            if (Array.isArray(parsed.p3Vocab)) {
                localStorage.setItem("p3_trabai_learned_ids", JSON.stringify(parsed.p3Vocab));
            }
            if (parsed.p1Vocab && typeof parsed.p1Vocab === "object") {
                Object.entries(parsed.p1Vocab).forEach(([k, v]) => {
                    if (k === "p1_trabai_learned_ids" || k.startsWith("p1_trabai_learned_ids_")) {
                        localStorage.setItem(k, JSON.stringify(v));
                    }
                });
            }
            if (parsed.p2Temp && typeof parsed.p2Temp === "object") {
                Object.entries(parsed.p2Temp).forEach(([k, v]) => {
                    if (k.startsWith("p2_temp_answers_")) {
                        localStorage.setItem(k, JSON.stringify(v));
                    }
                });
            }
            if (parsed.flowerGarden) {
                const rawG = JSON.stringify(parsed.flowerGarden);
                localStorage.setItem("flower_garden_data_v1", rawG);
                localStorage.setItem("flower_garden_toeic_v1", rawG);
            }
        } catch (e) {
            console.warn("Restore listening backup error:", e);
        }
        updateRouteProgress();
        updateListeningBackupUI();
        alert("✅ Đã khôi phục tiến độ TOEIC Listening thành công!");
    }

    window.openListeningBackupModal = function() {
        updateListeningBackupUI();
        const ov = document.getElementById("listeningBackupOverlay");
        if (ov) ov.style.display = "flex";
    };

    window.closeListeningBackupModal = function() {
        const ov = document.getElementById("listeningBackupOverlay");
        if (ov) ov.style.display = "none";
    };

    window.exportListeningProgressJSON = function() {
        try {
            const payload = collectListeningBackup();
            const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json;charset=utf-8" });
            const slug = (payload.studentName || "HocVien").normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-zA-Z0-9]/g, "_");
            const now = new Date();
            const p = (n) => String(n).padStart(2, "0");
            const fileName = `TOEIC_Listening_TienDo_${slug}_${now.getFullYear()}${p(now.getMonth() + 1)}${p(now.getDate())}_${p(now.getHours())}${p(now.getMinutes())}.json`;
            const a = document.createElement("a");
            a.href = URL.createObjectURL(blob);
            a.download = fileName;
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
            URL.revokeObjectURL(a.href);
        } catch (e) {
            alert("⚠️ Không thể tạo file sao lưu: " + e.message);
        }
    };

    window.copyListeningProgressCode = function() {
        try {
            const payload = collectListeningBackup();
            const code = "TOEIC_LISTENING_BACKUP::" + btoa(unescape(encodeURIComponent(JSON.stringify(payload))));
            if (navigator.clipboard && navigator.clipboard.writeText) {
                navigator.clipboard.writeText(code)
                    .then(() => alert("📋 Đã sao chép mã sao lưu TOEIC Listening!"))
                    .catch(() => prompt("Sao chép mã sao lưu này:", code));
            } else {
                prompt("Sao chép mã sao lưu này:", code);
            }
        } catch (e) {
            alert("⚠️ Không thể tạo mã sao lưu: " + e.message);
        }
    };

    window.toggleListeningPasteCode = function() {
        const sec = document.getElementById("listeningPasteCodeSection");
        if (!sec) return;
        sec.style.display = sec.style.display === "none" ? "block" : "none";
        if (sec.style.display === "block") {
            const ta = document.getElementById("listeningProgressCodeTextarea");
            if (ta) ta.focus();
        }
    };

    window.handleListeningProgressFile = function(event) {
        const file = event.target.files && event.target.files[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = (e) => {
            try {
                applyRestoredListeningBackup(JSON.parse(e.target.result));
                event.target.value = "";
            } catch (_) {
                alert("⚠️ File sao lưu không đúng định dạng JSON.");
            }
        };
        reader.readAsText(file);
    };

    window.importListeningProgressFromCode = function() {
        const ta = document.getElementById("listeningProgressCodeTextarea");
        const raw = ta ? ta.value.trim() : "";
        if (!raw) {
            alert("Vui lòng dán mã sao lưu vào ô nhập!");
            return;
        }
        try {
            const jsonStr = raw.startsWith("TOEIC_LISTENING_BACKUP::")
                ? decodeURIComponent(escape(atob(raw.slice("TOEIC_LISTENING_BACKUP::".length))))
                : raw;
            applyRestoredListeningBackup(JSON.parse(jsonStr));
            ta.value = "";
            window.toggleListeningPasteCode();
        } catch (_) {
            alert("⚠️ Mã sao lưu không hợp lệ!");
        }
    };

    const lsBackupOv = document.getElementById("listeningBackupOverlay");
    if (lsBackupOv) {
        lsBackupOv.addEventListener("click", (e) => {
            if (e.target === lsBackupOv) window.closeListeningBackupModal();
        });
    }

    if (resetProgressBtn) {
        resetProgressBtn.addEventListener("click", () => {
            if (confirm("Bạn có chắc chắn muốn xóa toàn bộ lịch sử làm bài (lộ trình, từ vựng đã thuộc và bài đang làm dở)? Dữ liệu không thể khôi phục sau khi xóa.")) {
                localStorage.removeItem("toeic_answered_questions");
                localStorage.removeItem("p3_trabai_learned_ids");
                try {
                    const toRemove = [];
                    for (let i = 0; i < localStorage.length; i++) {
                        const k = localStorage.key(i);
                        if (k && (k === "p1_trabai_learned_ids" || k.startsWith("p1_trabai_learned_ids_") || k.startsWith("p2_temp_answers_"))) {
                            toRemove.push(k);
                        }
                    }
                    toRemove.forEach(k => localStorage.removeItem(k));
                } catch (_) {}
                location.reload();
            }
        });
    }

    // Global Event Delegate for answered choice translations (Inspired by 'luyen-nghe-chong-diec' mechanics)
    document.addEventListener("click", (e) => {
        const optionBtn = e.target.closest(".choice-option");
        if (optionBtn && optionBtn.classList.contains("checked-done")) {
            const trans = optionBtn.querySelector(".c-trans");
            if (trans) {
                trans.style.display = trans.style.display === "block" ? "none" : "block";
            }
            e.stopPropagation();
        }
    });

    // Clear student name & class on reload to force re-entry (F5)
    localStorage.removeItem("studentName");
    localStorage.removeItem("studentClass");
    try {
        sessionStorage.removeItem("studentName");
        sessionStorage.removeItem("studentClass");
    } catch (_) {}
    checkStudentName();

    // Initialize default view state
    switchView(state.activeView);
});