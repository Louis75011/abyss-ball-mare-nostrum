/* ABYSS BALL : Mare Nostrum - game engine. js/socle.js (common pause menu) must be loaded first. */
        /**
         * ============================================================================
         * 1. SYNTHÉTISEUR AUDIO WEB AUDIO API
         * ============================================================================
         */
        const MUTE_KEY = 'abyss_ball_muted';

        class MareNostrumAudio {
            constructor() {
                this.ctx = null;
                this.muted = false;
                this.level = 1;
                try { this.muted = localStorage.getItem(MUTE_KEY) === '1'; } catch (e) {}
            }
            init() {
                if (!this.ctx) {
                    const AC = window.AudioContext || window.webkitAudioContext;
                    this.ctx = new AC();
                }
                if (this.ctx.state === 'suspended') this.ctx.resume();
            }
            setMuted(muted) {
                this.muted = muted;
                try { localStorage.setItem(MUTE_KEY, muted ? '1' : '0'); } catch (e) {}
            }
            toggle() {
                this.setMuted(!this.muted);
                return this.muted;
            }
            tone(f1, f2, dur, type = 'sine', vol = 0.1, delay = 0) {
                if (this.muted || this.level <= 0) return;
                try {
                    this.init();
                    const t = this.ctx.currentTime + delay;
                    const osc = this.ctx.createOscillator();
                    const gain = this.ctx.createGain();
                    osc.type = type;
                    osc.frequency.setValueAtTime(f1, t);
                    if (f2 !== f1) osc.frequency.exponentialRampToValueAtTime(Math.max(20, f2), t + dur);
                    gain.gain.setValueAtTime(vol * this.level, t);
                    gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
                    osc.connect(gain);
                    gain.connect(this.ctx.destination);
                    osc.start(t);
                    osc.stop(t + dur);
                } catch (e) {}
            }
            whistle() {
                this.tone(2350, 2600, 0.16, 'sine', 0.08);
                this.tone(2600, 2250, 0.24, 'sine', 0.08, 0.15);
            }
            bubble() { this.tone(310, 680, 0.1, 'sine', 0.065); }
            depthShift(up) { this.tone(up ? 280 : 480, up ? 520 : 240, 0.13, 'triangle', 0.075); }
            encounter() {
                this.tone(180, 105, 0.15, 'sawtooth', 0.11);
                this.tone(360, 540, 0.18, 'triangle', 0.11, 0.07);
            }
            special() {
                this.tone(220, 880, 0.34, 'sawtooth', 0.12);
                this.tone(440, 1140, 0.34, 'sine', 0.12, 0.1);
            }
            impact() { this.tone(135, 42, 0.25, 'square', 0.14); }
            rebound() {
                this.tone(520, 240, 0.16, 'triangle', 0.14);
                this.tone(380, 620, 0.14, 'sine', 0.11, 0.08);
            }
            goal() {
                [523.25, 659.25, 783.99, 1046.5].forEach((n, i) => this.tone(n, n, 0.28, 'triangle', 0.12, i * 0.1));
            }
            levelUp() {
                [440, 554.37, 659.25, 880].forEach((n, i) => this.tone(n, n, 0.17, 'sine', 0.12, i * 0.09));
            }
        }
        const sfx = new MareNostrumAudio();

        /**
         * ============================================================================
         * 2. BASE DE DONNÉES : TECHNIQUES, ACCESSOIRES, 16 JOUEURS LATINS & ÉQUIPES
         * ============================================================================
         */
        const STRATA_NAMES = ['Surface', 'Médian', 'Profond'];
        const STRATA_SHORT = ['S', 'M', 'P'];

        const SKILLS_DB = {
            tir_feuille_morte: {
                id: 'tir_feuille_morte',
                name: 'Tir Feuille Morte Subaquatique',
                cat: 'TIR',
                cost: 20,
                bonusVal: 7,
                aura: 'Vortex de Neptune',
                effect: null,
                price: 120,
                desc: '+7 TIR. Trajectoire plongeante imprévisible.'
            },
            tigre_marin: {
                id: 'tigre_marin',
                name: 'Morsure du Tigre Marin',
                cat: 'TIR',
                cost: 30,
                bonusVal: 11,
                aura: 'Feu Abyssal',
                effect: 'knockback',
                price: 220,
                desc: '+11 TIR. Frappe féroce qui écarte le premier défenseur.'
            },
            frappe_jecht: {
                id: 'frappe_jecht',
                name: 'Frappe Jecht-Abyssale',
                cat: 'TIR',
                cost: 38,
                bonusVal: 15,
                aura: 'Frappe Jecht-Abyssale',
                effect: 'knockback',
                price: 350,
                desc: '+15 TIR. Acrobate ultime des profondeurs brisant les barrages.'
            },
            deluge_neptune: {
                id: 'deluge_neptune',
                name: 'Déluge de Neptune',
                cat: 'TIR',
                cost: 44,
                bonusVal: 19,
                aura: 'Colère Souveraine des Abysses',
                effect: 'knockback',
                price: 550,
                desc: '+19 TIR. Raz-de-marée divin réservé aux maîtres de Mare Nostrum.'
            },
            tir_venin: {
                id: 'tir_venin',
                name: 'Tir Venin de Méduse',
                cat: 'TIR',
                cost: 24,
                bonusVal: 8,
                aura: 'Vortex de Neptune',
                effect: 'poison',
                price: 160,
                desc: '+8 TIR. Toxine marine réduisant l\'ARR du gardien (-5 ARR).'
            },
            esquive_spirale: {
                id: 'esquive_spirale',
                name: 'Esquive Spirale d\'Ostia',
                cat: 'DRI',
                cost: 14,
                bonusVal: 7,
                aura: 'Vortex de Neptune',
                effect: null,
                price: 110,
                desc: '+7 DRI. Vrille hydrodynamique pour effacer le marquage.'
            },
            feinte_aurore: {
                id: 'feinte_aurore',
                name: 'Dribble de l\'Aurore',
                cat: 'DRI',
                cost: 22,
                bonusVal: 12,
                aura: 'Feu Abyssal',
                effect: null,
                price: 210,
                desc: '+12 DRI. Double changement d\'appui fulgurant.'
            },
            une_deux_imperial: {
                id: 'une_deux_imperial',
                name: 'Une-Deux Impérial',
                cat: 'PAS',
                cost: 22,
                bonusVal: 10,
                aura: 'Synergie Romaine',
                effect: 'boost_receiver',
                price: 180,
                desc: '+10 PAS. Relais éclair qui accélère la réception du coéquipier.'
            },
            passe_siphon: {
                id: 'passe_siphon',
                name: 'Passe Siphon',
                cat: 'PAS',
                cost: 16,
                bonusVal: 8,
                aura: 'Vortex de Neptune',
                effect: 'drain',
                price: 130,
                desc: '+8 PAS. Draine 18 END à tout adversaire tentant l\'interception.'
            },
            tacle_torpille: {
                id: 'tacle_torpille',
                name: 'Tacle Torpille Prétorien',
                cat: 'TAC',
                cost: 16,
                bonusVal: 9,
                aura: 'Feu Abyssal',
                effect: 'stun',
                price: 140,
                desc: '+9 TAC. Charge sous-marine qui étourdit le porteur.'
            },
            muraille_atlantide: {
                id: 'muraille_atlantide',
                name: 'Muraille d\'Atlantide',
                cat: 'INT',
                cost: 18,
                bonusVal: 11,
                aura: 'Vortex de Neptune',
                effect: null,
                price: 190,
                desc: '+11 INT. Onde de pression bloquant les passes et tirs.'
            },
            arret_leviathan: {
                id: 'arret_leviathan',
                name: 'Arrêt Léviathan',
                cat: 'ARR',
                cost: 22,
                bonusVal: 11,
                aura: 'Feu Abyssal',
                effect: null,
                price: 190,
                desc: '+11 ARR. Parade impériale repoussant les tirs les plus violents.'
            }
        };

        const ACCESSORIES_DB = {
            anneau_neptune: {
                id: 'anneau_neptune',
                name: 'Anneau de Neptune',
                bonuses: { VIT: 2, DRI: 3 },
                price: 140,
                desc: '+2 VIT, +3 DRI'
            },
            jambieres_hermes: {
                id: 'jambieres_hermes',
                name: 'Jambières d\'Hermès',
                bonuses: { VIT: 4, END: 15 },
                price: 180,
                desc: '+4 VIT, +15 END'
            },
            brassard_mars: {
                id: 'brassard_mars',
                name: 'Brassard de Mars',
                bonuses: { TIR: 4, TAC: 2 },
                price: 170,
                desc: '+4 TIR, +2 TAC'
            },
            diademe_minerve: {
                id: 'diademe_minerve',
                name: 'Diadème de Minerve',
                bonuses: { PAS: 4, INT: 4 },
                price: 200,
                desc: '+4 PAS, +4 INT'
            },
            gantelets_hercule: {
                id: 'gantelets_hercule',
                name: 'Gantelets d\'Hercule',
                bonuses: { ARR: 5, END: 20 },
                price: 220,
                desc: '+5 ARR, +20 END'
            },
            trident_poseidon: {
                id: 'trident_poseidon',
                name: 'Trident de Poséidon (Relique)',
                bonuses: { TIR: 6, VIT: 4 },
                price: 900,
                desc: '+6 TIR, +4 VIT • Relique Postgame'
            }
        };

        const FOUNDERS_POOL = [
            {
                id: 'cassius',
                num: 'X',
                name: 'Cassius',
                epicTitle: 'Le Prodige d\'Ostia',
                role: 'ATT',
                affinity: 'Eau Vive',
                bio: 'Capitaine charismatique élevé sur les quais d\'Ostia. Son agilité dans les trois strates et son Tir Feuille Morte inspirent toute la légion.',
                signatureName: 'Tir Feuille Morte Subaquatique',
                hairColor: '#F3AF21',
                skinColor: '#fed7aa',
                visorColor: '#38BDF8',
                headgear: 'bandeau',
                stats: { END: 120, VIT: 13, TIR: 14, PAS: 13, DRI: 14, TAC: 7, INT: 7, ARR: 3 },
                skills: ['tir_feuille_morte', 'esquive_spirale'],
                accessory: 'anneau_neptune'
            },
            {
                id: 'aurelius',
                num: 'IX',
                name: 'Aurelius',
                epicTitle: 'Le Tigre des Abysses',
                role: 'ATT',
                affinity: 'Magma',
                bio: 'Avant-centre fougueux à la puissance brute redoutable. Ses frappes brûlantes transpercent les rideaux défensifs adverses.',
                signatureName: 'Morsure du Tigre Marin',
                hairColor: '#f97316',
                skinColor: '#fdba74',
                visorColor: '#fde047',
                headgear: 'bandeau',
                stats: { END: 125, VIT: 12, TIR: 16, PAS: 9, DRI: 12, TAC: 8, INT: 6, ARR: 3 },
                skills: ['tigre_marin'],
                accessory: null
            },
            {
                id: 'lucius',
                num: 'VIII',
                name: 'Lucius',
                epicTitle: 'L\'Architecte du Courant',
                role: 'MIL',
                affinity: 'Courant',
                bio: 'Meneur de jeu visionnaire capable d\'envoyer des passes millimétrées dans le dos des défenses ou de drainer l\'endurance adverse.',
                signatureName: 'Passe Siphon & Une-Deux Impérial',
                hairColor: '#38BDF8',
                skinColor: '#e2e8f0',
                visorColor: '#a7f3d0',
                headgear: 'laurier',
                stats: { END: 130, VIT: 13, TIR: 11, PAS: 16, DRI: 14, TAC: 10, INT: 11, ARR: 4 },
                skills: ['passe_siphon', 'une_deux_imperial'],
                accessory: null
            },
            {
                id: 'valerius',
                num: 'VII',
                name: 'Valerius',
                epicTitle: 'L\'Aile de Mercure',
                role: 'DEF',
                affinity: 'Vent Marin',
                bio: 'Défenseur latéral véloce qui couvre toutes les profondeurs en un battement de palmes pour couper les contre-attaques.',
                signatureName: 'Muraille d\'Atlantide',
                hairColor: '#34d399',
                skinColor: '#fed7aa',
                visorColor: '#38BDF8',
                headgear: 'bandeau',
                stats: { END: 125, VIT: 14, TIR: 8, PAS: 12, DRI: 11, TAC: 13, INT: 13, ARR: 4 },
                skills: ['muraille_atlantide'],
                accessory: null
            },
            {
                id: 'severus',
                num: 'IV',
                name: 'Severus',
                epicTitle: 'Le Rempart Prétorien',
                role: 'DEF',
                affinity: 'Roc',
                bio: 'Colosse impassible formé dans les courants glacés du Tibre. Son Tacle Torpille stoppe net les meilleurs attaquants.',
                signatureName: 'Tacle Torpille Prétorien',
                hairColor: '#94a3b8',
                skinColor: '#cbd5e1',
                visorColor: '#f87171',
                headgear: 'casque',
                stats: { END: 135, VIT: 10, TIR: 7, PAS: 10, DRI: 8, TAC: 16, INT: 14, ARR: 5 },
                skills: ['tacle_torpille'],
                accessory: null
            },
            {
                id: 'octavius',
                num: 'I',
                name: 'Octavius',
                epicTitle: 'Le Gardien du Léviathan',
                role: 'GAR',
                affinity: 'Abysse',
                bio: 'Dernier rempart impérial aux réflexes félins. Même sous la pression des tirs spéciaux, il protège la cage d\'Ostia.',
                signatureName: 'Arrêt Léviathan',
                hairColor: '#f8fafc',
                skinColor: '#cbd5e1',
                visorColor: '#F3AF21',
                headgear: 'casque',
                stats: { END: 145, VIT: 10, TIR: 5, PAS: 11, DRI: 8, TAC: 9, INT: 11, ARR: 17 },
                skills: ['arret_leviathan'],
                accessory: null
            }
        ];

        const MERCATO_ARCHETYPES = [
            { id: 'tiberius', num: 'XI', name: 'Tiberius', role: 'ATT', affinity: 'Venin', lvlDelta: 0, basePrice: 150, hairColor: '#c084fc', skinColor: '#fde68a', visorColor: '#f472b6', headgear: 'bandeau', bio: 'Ailier rusé de Naples, maître du Tir Venin.', baseStats: { END: 120, VIT: 14, TIR: 15, PAS: 12, DRI: 14, TAC: 7, INT: 8, ARR: 3 }, growth: { END: 9, VIT: 1, TIR: 2, PAS: 1, DRI: 1, TAC: 0, INT: 0, ARR: 0 }, skills: ['tir_venin', 'esquive_spirale'] },
            { id: 'gaius', num: 'VI', name: 'Gaius', role: 'MIL', affinity: 'Marée', lvlDelta: 0, basePrice: 165, hairColor: '#2dd4bf', skinColor: '#fed7aa', visorColor: '#fde047', headgear: 'laurier', bio: 'Milieu récupérateur infatigable dans l\'entrejeu.', baseStats: { END: 132, VIT: 12, TIR: 9, PAS: 14, DRI: 12, TAC: 14, INT: 14, ARR: 4 }, growth: { END: 10, VIT: 1, TIR: 0, PAS: 1, DRI: 1, TAC: 1, INT: 1, ARR: 0 }, skills: ['tacle_torpille', 'passe_siphon'] },
            { id: 'marcus', num: 'V', name: 'Marcus', role: 'DEF', affinity: 'Corail', lvlDelta: -1, basePrice: 135, hairColor: '#60a5fa', skinColor: '#cbd5e1', visorColor: '#38BDF8', headgear: 'casque', bio: 'Sentinelle tactique spécialiste de l\'interception.', baseStats: { END: 128, VIT: 11, TIR: 8, PAS: 13, DRI: 10, TAC: 13, INT: 15, ARR: 5 }, growth: { END: 10, VIT: 1, TIR: 0, PAS: 1, DRI: 0, TAC: 1, INT: 2, ARR: 0 }, skills: ['muraille_atlantide'] },
            { id: 'flavius', num: 'XIV', name: 'Flavius', role: 'ATT', affinity: 'Éclair', lvlDelta: 1, basePrice: 210, hairColor: '#fde047', skinColor: '#fed7aa', visorColor: '#f97316', headgear: 'bandeau', bio: 'Flèche dorée de Syracuse, vitesse fulgurante.', baseStats: { END: 118, VIT: 16, TIR: 14, PAS: 13, DRI: 15, TAC: 6, INT: 7, ARR: 3 }, growth: { END: 8, VIT: 2, TIR: 1, PAS: 1, DRI: 2, TAC: 0, INT: 0, ARR: 0 }, skills: ['feinte_aurore'] },
            { id: 'drusus', num: 'III', name: 'Drusus', role: 'DEF', affinity: 'Granit', lvlDelta: 1, basePrice: 220, hairColor: '#fb7185', skinColor: '#e2e8f0', visorColor: '#fde047', headgear: 'casque', bio: 'Vétéran des bassins profonds, redoutable au duel.', baseStats: { END: 142, VIT: 10, TIR: 7, PAS: 11, DRI: 9, TAC: 16, INT: 15, ARR: 6 }, growth: { END: 11, VIT: 0, TIR: 0, PAS: 1, DRI: 0, TAC: 2, INT: 1, ARR: 0 }, skills: ['tacle_torpille', 'muraille_atlantide'] },
            { id: 'scipio', num: 'XII', name: 'Scipio', role: 'MIL', affinity: 'Sagesse', lvlDelta: 1, basePrice: 240, hairColor: '#818cf8', skinColor: '#fed7aa', visorColor: '#38BDF8', headgear: 'laurier', bio: 'Maître tacticien dictant le tempo depuis le centre.', baseStats: { END: 135, VIT: 13, TIR: 13, PAS: 17, DRI: 15, TAC: 11, INT: 13, ARR: 4 }, growth: { END: 10, VIT: 1, TIR: 1, PAS: 2, DRI: 1, TAC: 1, INT: 1, ARR: 0 }, skills: ['une_deux_imperial', 'tir_feuille_morte'] },
            { id: 'corvus', num: 'XIII', name: 'Corvus', role: 'GAR', affinity: 'Ombre', lvlDelta: 0, basePrice: 200, hairColor: '#a78bfa', skinColor: '#cbd5e1', visorColor: '#34d399', headgear: 'casque', bio: 'Gardien acrobate aux réflexes félins.', baseStats: { END: 145, VIT: 12, TIR: 6, PAS: 13, DRI: 9, TAC: 10, INT: 12, ARR: 18 }, growth: { END: 12, VIT: 1, TIR: 0, PAS: 1, DRI: 0, TAC: 0, INT: 1, ARR: 2 }, skills: ['arret_leviathan'] },
            { id: 'maxentius', num: 'XV', name: 'Maxentius', role: 'MIL', affinity: 'Tempête', lvlDelta: -1, basePrice: 140, hairColor: '#38bdf8', skinColor: '#fed7aa', visorColor: '#fbbf24', headgear: 'bandeau', bio: 'Polyvalent et endurant sur tout le bassin.', baseStats: { END: 138, VIT: 13, TIR: 12, PAS: 14, DRI: 13, TAC: 12, INT: 12, ARR: 4 }, growth: { END: 10, VIT: 1, TIR: 1, PAS: 1, DRI: 1, TAC: 1, INT: 1, ARR: 0 }, skills: ['passe_siphon'] },
            { id: 'hadrianus', num: 'XX', name: 'Hadrianus', role: 'ATT', affinity: 'Légende', lvlDelta: 2, basePrice: 340, hairColor: '#f43f5e', skinColor: '#fde68a', visorColor: '#F3AF21', headgear: 'laurier', bio: 'Champion d\'élite maîtrisant la Frappe Jecht-Abyssale.', baseStats: { END: 148, VIT: 15, TIR: 18, PAS: 14, DRI: 16, TAC: 10, INT: 10, ARR: 4 }, growth: { END: 11, VIT: 1, TIR: 2, PAS: 1, DRI: 2, TAC: 0, INT: 0, ARR: 0 }, skills: ['frappe_jecht', 'feinte_aurore'] },
            { id: 'neptunius', num: 'XXI', name: 'Neptunius', role: 'GAR', affinity: 'Océan', lvlDelta: 2, basePrice: 320, hairColor: '#00e5ff', skinColor: '#e2e8f0', visorColor: '#F3AF21', headgear: 'casque', bio: 'Gardien mythique des profondeurs impériales.', baseStats: { END: 160, VIT: 12, TIR: 7, PAS: 14, DRI: 10, TAC: 11, INT: 13, ARR: 20 }, growth: { END: 13, VIT: 1, TIR: 0, PAS: 1, DRI: 0, TAC: 1, INT: 1, ARR: 2 }, skills: ['arret_leviathan', 'muraille_atlantide'] }
        ];

        const CAMPAIGN_CHAPTERS = [
            {
                id: 0,
                roman: 'CHAPITRE I',
                rankLabel: 'Rang I • Niv. 1 à 2',
                title: "Le Bassin d'Ostia",
                enemyName: 'Novices du Tibre',
                enemyLevelRange: 'Niv. 1 à 2',
                enemyColor: '#f43f5e',
                tacticalStyle: 'Jeu direct et tacles appuyés',
                rewardDenarii: 140,
                rewardSkill: 'passe_siphon',
                desc: "Premier défi officiel de la Légion d'Ostia face aux robustes Novices du Tibre.",
                preDialogues: [
                    { speaker: 'Cassius', side: 'home', hair: '#F3AF21', text: "C'est l'heure, frères d'Ostia ! Cliquez directement sur un coéquipier ou dans l'espace libre pour déclencher nos passes en profondeur !" },
                    { speaker: 'Brutus (Tibre)', side: 'away', hair: '#f43f5e', text: "Vous osez défier les maîtres du Tibre ? Nos tacles vous renverront à la surface !" }
                ],
                postWinDialogues: [
                    { speaker: 'Lucius', side: 'home', hair: '#38BDF8', text: "Premier triomphe validé ! Notre jeu de passes en profondeur a fait merveille. Direction Naples !" }
                ],
                enemies: [
                    { num: 'IX', name: 'Brutus', lvl: 2, role: 'ATT', hairColor: '#fb7185', stats: { END: 105, VIT: 11, TIR: 12, PAS: 10, DRI: 11, TAC: 7, INT: 6, ARR: 3 }, skills: ['tir_feuille_morte'] },
                    { num: 'XI', name: 'Remus', lvl: 1, role: 'ATT', hairColor: '#fda4af', stats: { END: 100, VIT: 12, TIR: 11, PAS: 10, DRI: 12, TAC: 7, INT: 7, ARR: 3 }, skills: ['esquive_spirale'] },
                    { num: 'VIII', name: 'Tullius', lvl: 2, role: 'MIL', hairColor: '#e11d48', stats: { END: 112, VIT: 11, TIR: 9, PAS: 12, DRI: 11, TAC: 9, INT: 10, ARR: 4 }, skills: ['passe_siphon'] },
                    { num: 'IV', name: 'Cato', lvl: 2, role: 'DEF', hairColor: '#9f1239', stats: { END: 115, VIT: 10, TIR: 6, PAS: 9, DRI: 8, TAC: 13, INT: 11, ARR: 4 }, skills: ['tacle_torpille'] },
                    { num: 'V', name: 'Varro', lvl: 1, role: 'DEF', hairColor: '#881337', stats: { END: 110, VIT: 10, TIR: 6, PAS: 9, DRI: 8, TAC: 12, INT: 12, ARR: 4 }, skills: ['muraille_atlantide'] },
                    { num: 'I', name: 'Plautus', lvl: 2, role: 'GAR', hairColor: '#fecdd3', stats: { END: 122, VIT: 9, TIR: 4, PAS: 9, DRI: 7, TAC: 8, INT: 9, ARR: 14 }, skills: [] }
                ]
            },
            {
                id: 1,
                roman: 'CHAPITRE II',
                rankLabel: 'Rang II • Niv. 3 à 4',
                title: 'Les Catacombes de Naples',
                enemyName: 'Spectres de Parthénope',
                enemyLevelRange: 'Niv. 3 à 4',
                enemyColor: '#f97316',
                tacticalStyle: 'Attaque empoisonnée et harcèlement',
                rewardDenarii: 200,
                rewardAcc: 'jambieres_hermes',
                desc: "Dans les bassins souterrains de Naples, les Spectres emploient le Tir Venin de Méduse.",
                preDialogues: [
                    { speaker: 'Aurelius', side: 'home', hair: '#f97316', text: "Méfiez-vous de leurs attaques toxiques sur Octavius ! Il faut marquer avant qu'ils ne s'approchent." },
                    { speaker: 'Vespasien (Naples)', side: 'away', hair: '#fb923c', text: "Les eaux sombres de Parthénope seront votre tombeau sportif !" }
                ],
                postWinDialogues: [
                    { speaker: 'Octavius', side: 'home', hair: '#f8fafc', text: "La cage d'Ostia tient bon ! En route vers le Détroit de Messine." }
                ],
                enemies: [
                    { num: 'IX', name: 'Vespasien', lvl: 4, role: 'ATT', hairColor: '#fb923c', stats: { END: 125, VIT: 14, TIR: 16, PAS: 13, DRI: 15, TAC: 9, INT: 9, ARR: 4 }, skills: ['tir_venin', 'esquive_spirale'] },
                    { num: 'X', name: 'Nero', lvl: 3, role: 'ATT', hairColor: '#fdba74', stats: { END: 120, VIT: 14, TIR: 15, PAS: 12, DRI: 15, TAC: 8, INT: 8, ARR: 4 }, skills: ['tir_feuille_morte'] },
                    { num: 'VIII', name: 'Galba', lvl: 4, role: 'MIL', hairColor: '#ea580c', stats: { END: 130, VIT: 13, TIR: 12, PAS: 16, DRI: 14, TAC: 12, INT: 13, ARR: 5 }, skills: ['passe_siphon'] },
                    { num: 'IV', name: 'Otho', lvl: 3, role: 'DEF', hairColor: '#c2410c', stats: { END: 130, VIT: 11, TIR: 7, PAS: 11, DRI: 9, TAC: 16, INT: 15, ARR: 5 }, skills: ['tacle_torpille'] },
                    { num: 'V', name: 'Vitellius', lvl: 3, role: 'DEF', hairColor: '#9a3412', stats: { END: 130, VIT: 11, TIR: 7, PAS: 11, DRI: 10, TAC: 15, INT: 16, ARR: 5 }, skills: ['muraille_atlantide'] },
                    { num: 'I', name: 'Domitian', lvl: 4, role: 'GAR', hairColor: '#ffedd5', stats: { END: 142, VIT: 10, TIR: 5, PAS: 11, DRI: 8, TAC: 10, INT: 11, ARR: 17 }, skills: ['arret_leviathan'] }
                ]
            },
            {
                id: 2,
                roman: 'CHAPITRE III',
                rankLabel: 'Rang III • Niv. 5 à 6',
                title: 'Le Détroit de Messine',
                enemyName: 'Corsaires de Charybde',
                enemyLevelRange: 'Niv. 5 à 6',
                enemyColor: '#14b8a6',
                tacticalStyle: 'Contre-attaque éclair et changement de strates',
                rewardDenarii: 280,
                rewardSkill: 'tigre_marin',
                desc: "Les Corsaires maîtrisent les changements rapides entre Surface [S] et Profond [P].",
                preDialogues: [
                    { speaker: 'Valerius', side: 'home', hair: '#34d399', text: "Ils plongent et remontent sans cesse ! Utilisez [R] et [E] pour couvrir leur strate." },
                    { speaker: 'Scylla (Corsaires)', side: 'away', hair: '#2dd4bf', text: "Nos flèches marines sont insaisissables !" }
                ],
                postWinDialogues: [
                    { speaker: 'Aurelius', side: 'home', hair: '#f97316', text: "La Morsure du Tigre Marin a dompté le tourbillon !" }
                ],
                enemies: [
                    { num: 'X', name: 'Scylla', lvl: 6, role: 'ATT', hairColor: '#2dd4bf', stats: { END: 142, VIT: 17, TIR: 18, PAS: 15, DRI: 18, TAC: 10, INT: 10, ARR: 4 }, skills: ['feinte_aurore', 'tir_feuille_morte'] },
                    { num: 'VII', name: 'Charybde', lvl: 5, role: 'ATT', hairColor: '#5eead4', stats: { END: 138, VIT: 16, TIR: 17, PAS: 15, DRI: 17, TAC: 10, INT: 11, ARR: 4 }, skills: ['tigre_marin'] },
                    { num: 'VIII', name: 'Triton', lvl: 6, role: 'MIL', hairColor: '#0d9488', stats: { END: 148, VIT: 16, TIR: 14, PAS: 18, DRI: 17, TAC: 14, INT: 15, ARR: 5 }, skills: ['une_deux_imperial', 'muraille_atlantide'] },
                    { num: 'III', name: 'Nereus', lvl: 5, role: 'DEF', hairColor: '#0f766e', stats: { END: 145, VIT: 14, TIR: 9, PAS: 13, DRI: 12, TAC: 17, INT: 17, ARR: 5 }, skills: ['tacle_torpille'] },
                    { num: 'IV', name: 'Proteus', lvl: 5, role: 'DEF', hairColor: '#115e59', stats: { END: 145, VIT: 14, TIR: 9, PAS: 13, DRI: 12, TAC: 17, INT: 18, ARR: 5 }, skills: ['muraille_atlantide'] },
                    { num: 'I', name: 'Glaucus', lvl: 6, role: 'GAR', hairColor: '#ccfbf1', stats: { END: 160, VIT: 12, TIR: 6, PAS: 13, DRI: 10, TAC: 11, INT: 12, ARR: 19 }, skills: ['arret_leviathan'] }
                ]
            },
            {
                id: 3,
                roman: 'CHAPITRE IV',
                rankLabel: 'Rang IV • Niv. 7 à 8',
                title: "Le Sanctuaire d'Aréthuse",
                enemyName: 'Oracles de Syracuse',
                enemyLevelRange: 'Niv. 7 à 8',
                enemyColor: '#6366f1',
                tacticalStyle: 'Mur défensif géométrique et interception',
                rewardDenarii: 380,
                rewardAcc: 'diademe_minerve',
                desc: "Les Oracles d'Archimède dressent une muraille d'interception quasi impénétrable.",
                preDialogues: [
                    { speaker: 'Lucius', side: 'home', hair: '#38BDF8', text: "Évitez les passes longues dans l'axe ! Privilégiez les appels en profondeur sur les ailes." },
                    { speaker: 'Archimède (Oracles)', side: 'away', hair: '#818cf8', text: "La géométrie sacrée de Syracuse neutralise toute offensive." }
                ],
                postWinDialogues: [
                    { speaker: 'Cassius', side: 'home', hair: '#F3AF21', text: "Place à la finale impériale à Rome !" }
                ],
                enemies: [
                    { num: 'X', name: 'Pythagoras', lvl: 8, role: 'ATT', hairColor: '#818cf8', stats: { END: 155, VIT: 16, TIR: 20, PAS: 18, DRI: 19, TAC: 11, INT: 12, ARR: 5 }, skills: ['tir_feuille_morte', 'tir_venin'] },
                    { num: 'IX', name: 'Euclid', lvl: 7, role: 'ATT', hairColor: '#a5b4fc', stats: { END: 150, VIT: 16, TIR: 19, PAS: 17, DRI: 18, TAC: 11, INT: 13, ARR: 5 }, skills: ['tigre_marin'] },
                    { num: 'VIII', name: 'Archimède', lvl: 8, role: 'MIL', hairColor: '#4f46e5', stats: { END: 168, VIT: 15, TIR: 16, PAS: 22, DRI: 19, TAC: 16, INT: 20, ARR: 6 }, skills: ['une_deux_imperial', 'muraille_atlantide'] },
                    { num: 'IV', name: 'Thales', lvl: 7, role: 'DEF', hairColor: '#4338ca', stats: { END: 162, VIT: 14, TIR: 10, PAS: 15, DRI: 13, TAC: 19, INT: 21, ARR: 6 }, skills: ['muraille_atlantide', 'tacle_torpille'] },
                    { num: 'V', name: 'Zeno', lvl: 7, role: 'DEF', hairColor: '#3730a3', stats: { END: 162, VIT: 14, TIR: 10, PAS: 15, DRI: 13, TAC: 19, INT: 21, ARR: 6 }, skills: ['muraille_atlantide'] },
                    { num: 'I', name: 'Hipparchus', lvl: 8, role: 'GAR', hairColor: '#e0e7ff', stats: { END: 178, VIT: 12, TIR: 7, PAS: 14, DRI: 10, TAC: 12, INT: 14, ARR: 22 }, skills: ['arret_leviathan'] }
                ]
            },
            {
                id: 4,
                roman: 'CHAPITRE V',
                rankLabel: 'Rang V • Niv. 9 à 10',
                title: "L'Aqua-Colisée Impérial",
                enemyName: 'Garde Prétorienne',
                enemyLevelRange: 'Niv. 9 à 10',
                enemyColor: '#a855f7',
                tacticalStyle: 'Élite impériale complète',
                rewardDenarii: 600,
                rewardSkill: 'frappe_jecht',
                desc: "Finale de la campagne face au Capitaine Maximus et sa Frappe Jecht-Abyssale.",
                preDialogues: [
                    { speaker: 'Maximus (Prétoriens)', side: 'away', hair: '#c084fc', text: "Bienvenue sous le dôme de Rome, Ostia. Voyons si votre gardien survivra à ma Frappe Jecht-Abyssale !" },
                    { speaker: 'Cassius', side: 'home', hair: '#F3AF21', text: "Nous sommes prêts, Maximus ! Pour la gloire d'Ostia !" }
                ],
                postWinDialogues: [
                    { speaker: 'Cassius', side: 'home', hair: '#F3AF21', text: "Champions de Rome ! ... Mais quelle est cette secousse venue du fond de l'abysse ? Le Chapitre VI Postgame s'ouvre !" }
                ],
                enemies: [
                    { num: 'X', name: 'Maximus', lvl: 10, role: 'ATT', hairColor: '#c084fc', stats: { END: 180, VIT: 18, TIR: 23, PAS: 18, DRI: 21, TAC: 12, INT: 12, ARR: 5 }, skills: ['frappe_jecht', 'feinte_aurore'] },
                    { num: 'IX', name: 'Commodus', lvl: 9, role: 'ATT', hairColor: '#e879f9', stats: { END: 170, VIT: 18, TIR: 21, PAS: 17, DRI: 20, TAC: 12, INT: 13, ARR: 5 }, skills: ['tigre_marin', 'tir_venin'] },
                    { num: 'VIII', name: 'Aurelian', lvl: 10, role: 'MIL', hairColor: '#9333ea', stats: { END: 180, VIT: 16, TIR: 18, PAS: 22, DRI: 20, TAC: 18, INT: 19, ARR: 6 }, skills: ['une_deux_imperial', 'muraille_atlantide'] },
                    { num: 'IV', name: 'Trajan', lvl: 9, role: 'DEF', hairColor: '#7e22ce', stats: { END: 175, VIT: 15, TIR: 11, PAS: 15, DRI: 14, TAC: 22, INT: 21, ARR: 6 }, skills: ['tacle_torpille', 'muraille_atlantide'] },
                    { num: 'V', name: 'Hadrian', lvl: 9, role: 'DEF', hairColor: '#6b21a8', stats: { END: 175, VIT: 15, TIR: 11, PAS: 15, DRI: 14, TAC: 21, INT: 22, ARR: 6 }, skills: ['tacle_torpille'] },
                    { num: 'I', name: 'Augustus', lvl: 10, role: 'GAR', hairColor: '#f3e8ff', stats: { END: 200, VIT: 13, TIR: 8, PAS: 15, DRI: 11, TAC: 13, INT: 15, ARR: 25 }, skills: ['arret_leviathan'] }
                ]
            },
            {
                id: 5,
                roman: 'CHAPITRE VI • POSTGAME',
                rankLabel: 'Rang VI • Niv. 12 à 14',
                title: 'Le Trône de Neptune',
                enemyName: "L'Armada Engloutie",
                enemyLevelRange: 'Niv. 12 à 14',
                enemyColor: '#00e5ff',
                isPostgame: true,
                tacticalStyle: 'Légende des Abysses • Déluge de Neptune',
                rewardDenarii: 2500,
                rewardSkill: 'deluge_neptune',
                rewardAcc: 'trident_poseidon',
                desc: "Défi ultime post-victoire face aux anciens rois des mers armés du Déluge de Neptune.",
                preDialogues: [
                    { speaker: 'Poseidonus (Armada)', side: 'away', hair: '#00e5ff', text: "Vous avez conquis l'Empire terrestre, mortels. Affrontez maintenant les souverains éternels du Trône de Neptune !" },
                    { speaker: 'Cassius', side: 'home', hair: '#F3AF21', text: "Même face aux légendes englouties, la Légion d'Ostia ne reculera jamais !" }
                ],
                postWinDialogues: [
                    { speaker: 'Poseidonus (Armada)', side: 'away', hair: '#00e5ff', text: "Incroyable... Prenez le Trident de Poséidon et le secret du Déluge de Neptune. Vous êtes les véritables dieux de Mare Nostrum !" }
                ],
                enemies: [
                    { num: 'X', name: 'Poseidonus', lvl: 14, role: 'ATT', hairColor: '#00e5ff', stats: { END: 215, VIT: 21, TIR: 27, PAS: 21, DRI: 24, TAC: 14, INT: 14, ARR: 6 }, skills: ['deluge_neptune', 'frappe_jecht'] },
                    { num: 'IX', name: 'Oceanus', lvl: 13, role: 'ATT', hairColor: '#38BDF8', stats: { END: 200, VIT: 20, TIR: 25, PAS: 20, DRI: 23, TAC: 14, INT: 15, ARR: 6 }, skills: ['frappe_jecht', 'feinte_aurore'] },
                    { num: 'VIII', name: 'Atlas', lvl: 14, role: 'MIL', hairColor: '#0284c7', stats: { END: 215, VIT: 18, TIR: 21, PAS: 26, DRI: 23, TAC: 21, INT: 23, ARR: 7 }, skills: ['une_deux_imperial', 'muraille_atlantide'] },
                    { num: 'IV', name: 'Cronus', lvl: 13, role: 'DEF', hairColor: '#0369a1', stats: { END: 210, VIT: 17, TIR: 13, PAS: 18, DRI: 16, TAC: 25, INT: 25, ARR: 7 }, skills: ['tacle_torpille', 'muraille_atlantide'] },
                    { num: 'V', name: 'Hyperion', lvl: 13, role: 'DEF', hairColor: '#075985', stats: { END: 210, VIT: 17, TIR: 13, PAS: 18, DRI: 16, TAC: 25, INT: 25, ARR: 7 }, skills: ['muraille_atlantide'] },
                    { num: 'I', name: 'Leviathan', lvl: 14, role: 'GAR', hairColor: '#e0f2fe', stats: { END: 240, VIT: 15, TIR: 9, PAS: 18, DRI: 12, TAC: 15, INT: 18, ARR: 29 }, skills: ['arret_leviathan'] }
                ]
            }
        ];

        const FORMATIONS = {
            phalange: {
                id: 'phalange',
                name: '2-1-2 Offensive (Phalange)',
                desc: '2 Attaquants, 1 Meneur central, 2 Défenseurs. Idéale pour les appels en profondeur.',
                coords: [
                    { x: 350, y: 185 }, { x: 350, y: 395 },
                    { x: 295, y: 290 },
                    { x: 195, y: 180 }, { x: 195, y: 400 },
                    { x: 105, y: 290 }
                ]
            },
            equilibree: {
                id: 'equilibree',
                name: '1-2-2 Équilibrée',
                desc: '1 Pointe, 2 Milieux relayeurs, 2 Défenseurs. Contrôle optimal de la sphère.',
                coords: [
                    { x: 380, y: 290 },
                    { x: 295, y: 195 }, { x: 295, y: 385 },
                    { x: 190, y: 185 }, { x: 190, y: 395 },
                    { x: 105, y: 290 }
                ]
            },
            defensive: {
                id: 'defensive',
                name: '2-2-1 Défensive (Tortue)',
                desc: 'Verrouille l\'accès à la surface de réparation avec double rideau.',
                coords: [
                    { x: 365, y: 290 },
                    { x: 270, y: 210 }, { x: 270, y: 370 },
                    { x: 175, y: 175 }, { x: 175, y: 405 },
                    { x: 105, y: 290 }
                ]
            }
        };

        /**
         * ============================================================================
         * 3. SAUVEGARDE UNIFIÉE (localStorage) & ÉTALONNAGE DYNAMIQUE DES NIVEAUX
         * ============================================================================
         */
        const SAVE_KEY = 'abyss_ball_mare_nostrum_v3';

        function createInitialSave() {
            const roster = FOUNDERS_POOL.map(tpl => ({
                ...JSON.parse(JSON.stringify(tpl)),
                level: 1,
                xp: 0,
                xpMax: 100,
                statPoints: 0
            }));

            return {
                hasSeenIntro: false,
                clubName: "Légion d'Ostia",
                primaryColor: '#0F2A6B',
                accentColor: '#F3AF21',
                formation: 'phalange',
                mentality: 'balanced',
                denarii: 250,
                roster,
                unlockedSkills: ['tir_feuille_morte', 'tigre_marin', 'esquive_spirale', 'passe_siphon', 'une_deux_imperial', 'tacle_torpille', 'muraille_atlantide', 'arret_leviathan'],
                inventoryAccessories: ['anneau_neptune', 'brassard_mars'],
                adventureChapter: 0,
                tournamentRound: 0,
                cupsWon: 0,
                totalWins: 0
            };
        }

        let saveData = loadSave();

        function loadSave() {
            try {
                const raw = localStorage.getItem(SAVE_KEY);
                if (!raw) return createInitialSave();
                const parsed = JSON.parse(raw);
                if (!parsed.roster || parsed.roster.length < 6) return createInitialSave();
                return parsed;
            } catch (e) {
                return createInitialSave();
            }
        }

        function persistSave() {
            try {
                localStorage.setItem(SAVE_KEY, JSON.stringify(saveData));
            } catch (e) {}
            updateGlobalHUD();
            renderDiscoveryRibbon();
        }

        function getTeamAverageLevel() {
            if (!saveData.roster.length) return 1;
            const sum = saveData.roster.reduce((acc, p) => acc + (p.level || 1), 0);
            return Math.max(1, Math.round(sum / saveData.roster.length));
        }

        function buildScaledMercatoRecruit(arch) {
            const avgLvl = getTeamAverageLevel();
            const targetLvl = Math.max(1, avgLvl + arch.lvlDelta);
            const levelsGained = targetLvl - 1;
            const scaledStats = { ...arch.baseStats };
            for (const [k, g] of Object.entries(arch.growth)) {
                scaledStats[k] += g * levelsGained;
            }
            return {
                id: arch.id,
                num: arch.num,
                name: arch.name,
                role: arch.role,
                affinity: arch.affinity,
                bio: arch.bio,
                hairColor: arch.hairColor,
                skinColor: arch.skinColor,
                visorColor: arch.visorColor,
                headgear: arch.headgear,
                level: targetLvl,
                xp: 0,
                xpMax: Math.round(100 * Math.pow(1.22, levelsGained)),
                statPoints: 0,
                stats: scaledStats,
                skills: [...arch.skills],
                accessory: null,
                price: arch.basePrice + levelsGained * 45
            };
        }

        function getEffectiveStats(player) {
            const eff = { ...player.stats };
            if (player.accessory && ACCESSORIES_DB[player.accessory]) {
                for (const [k, v] of Object.entries(ACCESSORIES_DB[player.accessory].bonuses)) {
                    if (eff[k] !== undefined) eff[k] += v;
                }
            }
            return eff;
        }

        function grantPlayerXP(rp, amount) {
            rp.xp += amount;
            let leveled = false;
            while (rp.xp >= rp.xpMax) {
                rp.xp -= rp.xpMax;
                rp.level++;
                rp.xpMax = Math.round(rp.xpMax * 1.22);
                rp.statPoints += 3;
                rp.stats.END += 8;
                if (rp.role === 'ATT') { rp.stats.TIR += 1; rp.stats.DRI += 1; }
                else if (rp.role === 'MIL') { rp.stats.PAS += 1; rp.stats.VIT += 1; }
                else if (rp.role === 'DEF') { rp.stats.TAC += 1; rp.stats.INT += 1; }
                else if (rp.role === 'GAR') { rp.stats.ARR += 2; }
                leveled = true;
            }
            return leveled;
        }

        function drawPortraitToCanvas(canvasEl, playerObj, bgHex = '#0F2A6B') {
            if (!canvasEl) return;
            const c = canvasEl.getContext('2d');
            const w = canvasEl.width;
            const h = canvasEl.height;
            c.clearRect(0, 0, w, h);

            const g = c.createLinearGradient(0, 0, w, h);
            g.addColorStop(0, bgHex);
            g.addColorStop(1, '#071326');
            c.fillStyle = g;
            c.fillRect(0, 0, w, h);

            c.fillStyle = '#0f172a';
            c.beginPath();
            c.ellipse(w / 2, h + 4, w * 0.44, h * 0.28, 0, Math.PI, 0);
            c.fill();
            c.strokeStyle = '#F3AF21';
            c.lineWidth = 1.5;
            c.stroke();

            c.fillStyle = playerObj.skinColor || '#fed7aa';
            c.beginPath();
            c.arc(w / 2, h * 0.53, w * 0.26, 0, Math.PI * 2);
            c.fill();

            c.fillStyle = playerObj.hairColor || '#F3AF21';
            c.beginPath();
            c.moveTo(w * 0.19, h * 0.46);
            c.lineTo(w * 0.31, h * 0.13);
            c.lineTo(w * 0.5, h * 0.23);
            c.lineTo(w * 0.69, h * 0.11);
            c.lineTo(w * 0.81, h * 0.46);
            c.closePath();
            c.fill();

            if (playerObj.headgear === 'casque') {
                c.strokeStyle = '#F3AF21';
                c.lineWidth = Math.max(2, w * 0.04);
                c.beginPath();
                c.arc(w / 2, h * 0.5, w * 0.28, Math.PI * 1.05, Math.PI * 1.95);
                c.stroke();
            } else if (playerObj.headgear === 'laurier') {
                c.strokeStyle = '#34d399';
                c.lineWidth = Math.max(2, w * 0.035);
                c.beginPath();
                c.arc(w / 2, h * 0.48, w * 0.28, Math.PI * 1.1, Math.PI * 1.9);
                c.stroke();
            } else {
                c.fillStyle = '#F3AF21';
                c.fillRect(w * 0.24, h * 0.35, w * 0.52, h * 0.05);
            }

            c.fillStyle = playerObj.visorColor || '#38BDF8';
            c.fillRect(w * 0.3, h * 0.45, w * 0.4, h * 0.11);
            c.strokeStyle = '#ffffff';
            c.lineWidth = 1.2;
            c.strokeRect(w * 0.3, h * 0.45, w * 0.4, h * 0.11);
        }

        /**
         * ============================================================================
         * 4. ÉCRAN D'INTRODUCTION DES FONDATEURS & BANDEAU « DÉCOUVRIR L'ÉQUIPE »
         * ============================================================================
         */
        let introIndex = 0;
        let introAutoTimer = null;

        function openIntroShowcase() {
            introIndex = 0;
            switchView('intro');
            renderIntroFounder();
        }

        function stopIntroAutoplay() {
            if (introAutoTimer) {
                clearInterval(introAutoTimer);
                introAutoTimer = null;
            }
            const btn = document.getElementById('intro-btn-autoplay');
            if (btn) btn.textContent = '▶ Lecture Auto : OFF';
        }

        function renderIntroFounder() {
            const f = FOUNDERS_POOL[introIndex];
            const body = document.getElementById('intro-showcase-body');

            const statList = [
                { k: 'VIT', l: 'Vitesse', max: 22 },
                { k: 'TIR', l: 'Tir', max: 22 },
                { k: 'PAS', l: 'Passe', max: 22 },
                { k: 'DRI', l: 'Dribble', max: 22 },
                { k: 'TAC', l: 'Tacle', max: 22 },
                { k: 'INT', l: 'Interception', max: 22 },
                { k: 'ARR', l: 'Arrêt', max: 22 }
            ];

            body.innerHTML = `
                <div class="lg:col-span-5 flex flex-col items-center text-center bg-[#071326]/85 p-5 rounded-2xl border border-[#38BDF8]/30">
                    <div class="relative mb-3">
                        <canvas id="intro-portrait-canvas" width="150" height="150" class="rounded-2xl border-2 border-[#F3AF21] shadow-2xl"></canvas>
                        <span class="absolute -bottom-2 -right-2 px-2.5 py-0.5 rounded-lg bg-[#F3AF21] text-slate-950 font-title font-black text-xs shadow">
                            N° ${f.num} • ${f.role}
                        </span>
                    </div>
                    <h3 class="font-title text-2xl font-black text-white mt-1">${f.name}</h3>
                    <div class="text-xs font-tech uppercase tracking-widest text-[#38BDF8] mt-0.5">${f.epicTitle}</div>
                    <div class="mt-3 px-3 py-1.5 rounded-lg bg-[#0F2A6B]/60 border border-[#38BDF8]/30 text-xs text-amber-200">
                        ⚡ Technique Signature : <strong>${f.signatureName}</strong>
                    </div>
                </div>

                <div class="lg:col-span-7 space-y-4">
                    <div class="bg-[#071326]/80 p-4 rounded-xl border border-slate-800">
                        <div class="text-[11px] font-tech uppercase text-[#F3AF21] mb-1">Chronique du Fondateur (${introIndex + 1} / 6)</div>
                        <p class="text-sm text-slate-200 leading-relaxed">${f.bio}</p>
                        <div class="mt-2 text-xs text-[#38BDF8]">Affinité : <strong>${f.affinity}</strong> • Endurance de base : <strong>${f.stats.END} END</strong></div>
                    </div>

                    <div class="bg-[#071326]/80 p-4 rounded-xl border border-slate-800 space-y-2">
                        <div class="text-[11px] font-tech uppercase text-slate-400 mb-1">Attributs de Départ</div>
                        ${statList.map(st => {
                            const val = f.stats[st.k];
                            const pct = Math.min(100, Math.round((val / st.max) * 100));
                            return `
                                <div class="flex items-center gap-3 text-xs">
                                    <span class="w-24 text-slate-300 font-semibold">${st.l} (${st.k})</span>
                                    <div class="flex-1 h-2 bg-slate-900 rounded-full overflow-hidden">
                                        <div class="h-full bg-gradient-to-r from-[#38BDF8] to-[#F3AF21]" style="width:${pct}%"></div>
                                    </div>
                                    <span class="w-7 text-right font-tech font-bold text-white">${val}</span>
                                </div>
                            `;
                        }).join('')}
                    </div>
                </div>
            `;

            drawPortraitToCanvas(document.getElementById('intro-portrait-canvas'), f, saveData.primaryColor);

            const dotsEl = document.getElementById('intro-dots');
            dotsEl.innerHTML = FOUNDERS_POOL.map((item, idx) => `
                <button onclick="jumpToIntroFounder(${idx})" class="px-2.5 py-1 rounded-lg text-xs font-bold transition cursor-pointer ${
                    idx === introIndex ? 'bg-[#F3AF21] text-slate-950' : 'bg-slate-900 text-slate-400 hover:text-white'
                }">${item.name}</button>
            `).join('');
        }

        window.jumpToIntroFounder = (idx) => {
            introIndex = idx;
            sfx.bubble();
            renderIntroFounder();
        };

        document.getElementById('intro-btn-prev').onclick = () => {
            introIndex = (introIndex - 1 + FOUNDERS_POOL.length) % FOUNDERS_POOL.length;
            sfx.bubble();
            renderIntroFounder();
        };
        document.getElementById('intro-btn-next').onclick = () => {
            introIndex = (introIndex + 1) % FOUNDERS_POOL.length;
            sfx.bubble();
            renderIntroFounder();
        };
        document.getElementById('intro-btn-autoplay').onclick = () => {
            if (introAutoTimer) {
                stopIntroAutoplay();
            } else {
                document.getElementById('intro-btn-autoplay').textContent = '⏸ Lecture Auto : ON';
                introAutoTimer = setInterval(() => {
                    if (Salle.isOpen()) return;
                    introIndex = (introIndex + 1) % FOUNDERS_POOL.length;
                    renderIntroFounder();
                }, 3200);
            }
        };
        document.getElementById('intro-btn-skip').onclick = () => {
            stopIntroAutoplay();
            saveData.hasSeenIntro = true;
            persistSave();
            sfx.whistle();
            switchView('menu');
        };
        document.getElementById('btn-replay-intro').onclick = async () => {
            if (!(await confirmAbandon())) return;
            abandonMatch();
            sfx.bubble();
            openIntroShowcase();
        };

        let ribbonAutoScroll = null;

        function renderDiscoveryRibbon() {
            const track = document.getElementById('ribbon-cards-track');
            const sub = document.getElementById('ribbon-club-sub');
            if (!track) return;
            sub.textContent = saveData.clubName;

            track.innerHTML = saveData.roster.map((rp, idx) => {
                const eff = getEffectiveStats(rp);
                const keyStat = rp.role === 'ATT' ? `TIR ${eff.TIR} • DRI ${eff.DRI}`
                    : (rp.role === 'MIL' ? `PAS ${eff.PAS} • VIT ${eff.VIT}`
                    : (rp.role === 'DEF' ? `TAC ${eff.TAC} • INT ${eff.INT}`
                    : `ARR ${eff.ARR} • END ${eff.END}`));

                return `
                    <button onclick="openPlayerFromRibbon(${idx})" class="btn-abyss shrink-0 flex items-center gap-2 px-2.5 py-1 rounded-lg bg-[#071326]/90 hover:bg-[#0F2A6B] border ${
                        idx < 6 ? 'border-[#38BDF8]/40' : 'border-slate-700'
                    } text-left cursor-pointer" title="Cliquer pour inspecter ${rp.name} dans le Vestiaire">
                        <canvas id="ribbon-mini-${idx}" width="32" height="32" class="rounded-md border border-[#F3AF21]/70 shrink-0"></canvas>
                        <div>
                            <div class="flex items-center gap-1.5">
                                <span class="font-bold text-xs text-white">${rp.name}</span>
                                <span class="text-[9px] font-tech px-1 rounded bg-sky-950 text-[#38BDF8]">${rp.role}</span>
                                <span class="text-[9px] font-tech text-[#F3AF21]">NIV.${rp.level}</span>
                            </div>
                            <div class="text-[10px] text-slate-300 font-tech">END ${eff.END} | ${keyStat}</div>
                        </div>
                    </button>
                `;
            }).join('');

            saveData.roster.forEach((rp, idx) => {
                drawPortraitToCanvas(document.getElementById(`ribbon-mini-${idx}`), rp, saveData.primaryColor);
            });
        }

        window.openPlayerFromRibbon = (idx) => {
            if (match && match.state === 'playing') return;
            selectedRosterIdx = idx;
            activeLockerTab = 'roster';
            openLockerView();
        };

        document.getElementById('ribbon-prev').onclick = () => {
            document.getElementById('ribbon-cards-track').scrollBy({ left: -240, behavior: 'smooth' });
        };
        document.getElementById('ribbon-next').onclick = () => {
            document.getElementById('ribbon-cards-track').scrollBy({ left: 240, behavior: 'smooth' });
        };

        function startRibbonAutoTicker() {
            if (ribbonAutoScroll) clearInterval(ribbonAutoScroll);
            ribbonAutoScroll = setInterval(() => {
                const track = document.getElementById('ribbon-cards-track');
                const ribbon = document.getElementById('team-discovery-ribbon');
                if (!track || ribbon.classList.contains('hidden') || Salle.isOpen()) return;
                if (track.matches(':hover')) return;
                if (track.scrollLeft + track.clientWidth >= track.scrollWidth - 4) {
                    track.scrollTo({ left: 0, behavior: 'smooth' });
                } else {
                    track.scrollBy({ left: 1, behavior: 'auto' });
                }
            }, 35);
        }

        /**
         * ============================================================================
         * 5. NAVIGATION ENTRE LES VUES, AVENTURE & GESTION D'ÉQUIPE
         * ============================================================================
         */
        const views = ['intro', 'menu', 'setup', 'locker', 'match'];
        let activeLockerTab = 'roster';
        let selectedRosterIdx = 0;

        function switchView(name) {
            views.forEach(v => document.getElementById(`view-${v}`).classList.toggle('hidden', v !== name));
            document.body.classList.toggle('in-match', name === 'match');
            if (name === 'match') window.scrollTo(0, 0);
            document.getElementById('btn-home').classList.toggle('hidden', name === 'menu' || name === 'intro');
            document.getElementById('team-discovery-ribbon').classList.toggle('hidden', name === 'match' || name === 'intro');
            updateGlobalHUD();
        }

        function updateGlobalHUD() {
            document.getElementById('header-club-name').textContent = saveData.clubName;
            document.getElementById('menu-club-display').textContent = saveData.clubName;
            document.getElementById('header-avg-lvl').textContent = getTeamAverageLevel();
            document.getElementById('header-denarii').textContent = saveData.denarii;

            const chapDisplay = Math.min(6, saveData.adventureChapter + 1);
            document.getElementById('menu-adv-badge').textContent = saveData.adventureChapter >= 6 ? '6/6 COMPLET ✓' : `CHAP. ${chapDisplay} / 6`;
            document.getElementById('menu-tourney-badge').textContent = `TOUR ${saveData.tournamentRound + 1} / 3`;

            const totalSP = saveData.roster.reduce((sum, p) => sum + p.statPoints, 0);
            const spBadge = document.getElementById('menu-sp-badge');
            spBadge.textContent = `${totalSP} PTS DISP.`;
            spBadge.className = totalSP > 0
                ? 'text-[10px] font-tech px-2 py-0.5 rounded bg-amber-500/30 text-[#F3AF21] border border-[#F3AF21] animate-pulse'
                : 'text-[10px] font-tech px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 border border-emerald-400/40';

            document.getElementById('stat-wins').textContent = saveData.totalWins;
            document.getElementById('stat-chapters').textContent = `${Math.min(6, saveData.adventureChapter)}/6`;
            document.getElementById('stat-cups').textContent = saveData.cupsWon;
        }

        function friendlyPrize(chapIdx) {
            return 90 + chapIdx * 45;
        }

        function openAdventureView() {
            sfx.bubble();
            switchView('setup');
            document.getElementById('setup-subtitle').textContent = 'Campagne Narrative & Postgame';
            document.getElementById('setup-title').textContent = 'Mode Aventure : Mare Nostrum (6 Chapitres)';

            const container = document.getElementById('setup-content');
            container.innerHTML = `
                <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    ${CAMPAIGN_CHAPTERS.map((chap, idx) => {
                        const unlocked = idx <= saveData.adventureChapter;
                        const completed = idx < saveData.adventureChapter;
                        const isCurrent = idx === saveData.adventureChapter;
                        const rewards = [];
                        if (chap.rewardSkill) rewards.push(`Tech : ${SKILLS_DB[chap.rewardSkill].name}`);
                        if (chap.rewardAcc) rewards.push(`Relique : ${ACCESSORIES_DB[chap.rewardAcc].name}`);

                        return `
                            <div class="p-4 rounded-xl border-2 flex flex-col justify-between ${
                                chap.isPostgame && unlocked
                                    ? 'border-[#38BDF8] bg-gradient-to-br from-[#0F2A6B]/70 to-[#071326] shadow-[0_0_25px_rgba(56,189,248,0.25)]'
                                    : (isCurrent ? 'border-[#F3AF21] bg-amber-950/25 shadow-lg'
                                    : (completed ? 'border-emerald-500/50 bg-emerald-950/20' : 'border-slate-800 bg-slate-900/50 opacity-60'))
                            }">
                                <div>
                                    <div class="flex items-center justify-between mb-1.5">
                                        <span class="text-xs font-tech ${chap.isPostgame ? 'text-[#38BDF8]' : 'text-[#F3AF21]'}">${chap.roman}</span>
                                        <span class="text-[10px] font-bold px-2 py-0.5 rounded ${
                                            completed ? 'bg-emerald-500/20 text-emerald-300' : (isCurrent ? 'bg-amber-500/20 text-[#F3AF21]' : 'bg-slate-800 text-slate-500')
                                        }">
                                            ${completed ? 'COMPLÉTÉ ✓' : (isCurrent ? 'DISPONIBLE' : 'VERROUILLÉ')}
                                        </span>
                                    </div>
                                    <h3 class="font-title text-lg font-bold text-white">${chap.title}</h3>
                                    <div class="text-xs text-[#38BDF8] font-semibold mb-1">vs ${chap.enemyName} (${chap.enemyLevelRange})</div>
                                    <div class="text-[11px] text-amber-200/80 mb-2">Style : ${chap.tacticalStyle}</div>
                                    <p class="text-xs text-slate-300 mb-3">${chap.desc}</p>
                                </div>
                                <div>
                                    <div class="text-[11px] bg-[#071326]/90 border border-slate-800 rounded px-2.5 py-1.5 text-[#F3AF21] mb-3">
                                        ${completed ? `Butin déjà touché • Rejouer : +${friendlyPrize(idx)} Deniers en cas de victoire` : `Butin : +${chap.rewardDenarii} Deniers • ${rewards.join(' + ')}`}
                                    </div>
                                    ${unlocked ? `
                                        <button onclick="startChapterWithStory(${idx})" class="btn-abyss w-full py-2.5 rounded-lg ${isCurrent ? 'bg-gradient-to-r from-[#F3AF21] to-orange-500 text-slate-950 font-black' : 'bg-slate-800 text-[#38BDF8] font-bold'} font-title text-xs tracking-wider cursor-pointer">
                                            ${isCurrent ? 'LANCER LE CHAPITRE ➔' : 'REJOUER LE CHAPITRE'}
                                        </button>
                                    ` : ''}
                                </div>
                            </div>
                        `;
                    }).join('')}
                </div>
            `;
        }

        function openTournamentView() {
            sfx.bubble();
            switchView('setup');
            document.getElementById('setup-subtitle').textContent = 'Compétition Éliminatoire (XP & Deniers conservés)';
            document.getElementById('setup-title').textContent = 'Coupe des Abysses (3 Tours)';

            const cupRounds = [
                { round: 'Tour 1 : Quarts de Finale', chapIdx: 1, prize: 180 },
                { round: 'Tour 2 : Demi-Finale', chapIdx: 3, prize: 320 },
                { round: 'Tour 3 : Finale Impériale', chapIdx: 4, prize: 550 }
            ];

            const container = document.getElementById('setup-content');
            container.innerHTML = `
                <p class="text-xs text-slate-300">Élimination directe : une défaite renvoie au Tour 1, un match nul se rejoue.</p>
                <div class="grid grid-cols-1 md:grid-cols-3 gap-4">
                    ${cupRounds.map((r, idx) => {
                        const opp = CAMPAIGN_CHAPTERS[r.chapIdx];
                        const isCurrent = idx === saveData.tournamentRound;
                        const isDone = idx < saveData.tournamentRound;
                        return `
                            <div class="p-4 rounded-xl border-2 ${isCurrent ? 'border-[#38BDF8] bg-sky-950/30' : (isDone ? 'border-emerald-500/50 bg-emerald-950/20' : 'border-slate-800 bg-slate-900/50 opacity-65')}">
                                <div class="text-xs font-tech text-[#38BDF8] mb-1">${r.round}</div>
                                <h3 class="font-title text-lg font-bold text-white mb-0.5">${opp.enemyName}</h3>
                                <div class="text-xs text-[#F3AF21] mb-2">${opp.enemyLevelRange} • ${opp.tacticalStyle}</div>
                                <p class="text-xs text-slate-300 mb-3">${opp.desc}</p>
                                <div class="text-xs text-amber-300 mb-4">Prime de victoire : +${r.prize} Deniers</div>
                                ${isCurrent ? `
                                    <button onclick="launchMatch(${r.chapIdx}, 'tournament')" class="btn-abyss w-full py-2.5 rounded-lg bg-[#38BDF8] hover:bg-sky-300 text-slate-950 font-title font-black text-xs cursor-pointer">
                                        DISPUTER LE MATCH ➔
                                    </button>
                                ` : ''}
                            </div>
                        `;
                    }).join('')}
                </div>
            `;
        }

        function openFriendlyView() {
            sfx.bubble();
            switchView('setup');
            document.getElementById('setup-subtitle').textContent = 'Entraînement Unifié • L\'XP et les Deniers comptent pour l\'Aventure & le Tournoi';
            document.getElementById('setup-title').textContent = 'Match Amical : 6 Légions Graduées';

            const container = document.getElementById('setup-content');
            container.innerHTML = `
                <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    ${CAMPAIGN_CHAPTERS.map((chap, idx) => {
                        const prize = friendlyPrize(idx);
                        return `
                            <div class="p-4 rounded-xl border border-slate-700 bg-[#071326]/85 flex flex-col justify-between">
                                <div>
                                    <div class="flex items-center justify-between mb-1">
                                        <span class="text-xs font-tech text-[#F3AF21]">${chap.rankLabel}</span>
                                        <span class="w-3 h-3 rounded-full" style="background:${chap.enemyColor}"></span>
                                    </div>
                                    <h3 class="font-title text-lg font-bold text-white mb-1">${chap.enemyName}</h3>
                                    <div class="text-[11px] text-[#38BDF8] mb-1.5">Profil : ${chap.tacticalStyle}</div>
                                    <p class="text-xs text-slate-300 mb-4">${chap.desc}</p>
                                </div>
                                <button onclick="launchMatch(${idx}, 'friendly')" class="btn-abyss w-full py-2.5 rounded-lg bg-indigo-500 hover:bg-indigo-400 text-white font-bold text-xs cursor-pointer">
                                    Affronter (+${prize} Deniers & XP)
                                </button>
                            </div>
                        `;
                    }).join('')}
                </div>
            `;
        }

        function openLockerView() {
            sfx.bubble();
            switchView('locker');
            renderLockerTab(activeLockerTab);
        }

        document.querySelectorAll('.locker-tab').forEach(btn => {
            btn.onclick = () => {
                activeLockerTab = btn.dataset.tab;
                sfx.bubble();
                renderLockerTab(activeLockerTab);
            };
        });

        function renderLockerTab(tab) {
            document.getElementById('locker-club-title').textContent = `Gestion : ${saveData.clubName}`;
            document.querySelectorAll('.locker-tab').forEach(btn => {
                const active = btn.dataset.tab === tab;
                btn.className = active
                    ? 'locker-tab btn-abyss px-3.5 py-2 rounded-lg text-xs font-bold bg-[#38BDF8] text-slate-950 cursor-pointer'
                    : 'locker-tab btn-abyss px-3.5 py-2 rounded-lg text-xs font-bold bg-slate-800 text-slate-300 hover:bg-slate-700 cursor-pointer';
            });

            const container = document.getElementById('locker-tab-content');
            if (tab === 'roster') renderRosterSubTab(container);
            else if (tab === 'tactics') renderTacticsSubTab(container);
            else if (tab === 'mercato') renderMercatoSubTab(container);
            else if (tab === 'armory') renderArmorySubTab(container);
        }

        function renderRosterSubTab(container) {
            const p = saveData.roster[selectedRosterIdx] || saveData.roster[0];
            const eff = getEffectiveStats(p);

            const statDefs = [
                { k: 'END', label: 'Endurance Max', step: 10 },
                { k: 'VIT', label: 'Vitesse Nage', step: 1 },
                { k: 'TIR', label: 'Puissance Tir', step: 1 },
                { k: 'PAS', label: 'Précision Passe', step: 1 },
                { k: 'DRI', label: 'Dribble', step: 1 },
                { k: 'TAC', label: 'Tacle', step: 1 },
                { k: 'INT', label: 'Interception', step: 1 },
                { k: 'ARR', label: 'Arrêt Gardien', step: 1 }
            ];

            container.innerHTML = `
                <div class="grid grid-cols-1 lg:grid-cols-12 gap-5">
                    <div class="lg:col-span-4 space-y-2 max-h-[500px] overflow-y-auto pr-1">
                        <div class="text-[11px] font-tech uppercase text-[#38BDF8] px-1">6 Titulaires dans la Sphère</div>
                        ${saveData.roster.map((rp, idx) => {
                            const isStarter = idx < 6;
                            const isSel = idx === selectedRosterIdx;
                            return `
                                ${idx === 6 ? `<div class="text-[11px] font-tech uppercase text-slate-400 px-1 pt-2">Remplaçants (${saveData.roster.length - 6})</div>` : ''}
                                <div onclick="selectRosterPlayer(${idx})" class="p-2.5 rounded-xl border transition flex items-center justify-between cursor-pointer ${
                                    isSel ? 'border-[#38BDF8] bg-[#0F2A6B]/70' : 'border-slate-800 bg-[#071326]/80 hover:border-slate-600'
                                }">
                                    <div class="flex items-center gap-2.5">
                                        <span class="w-8 h-8 rounded-lg flex items-center justify-center font-title font-bold text-xs text-slate-950" style="background:${rp.hairColor}">
                                            ${rp.num}
                                        </span>
                                        <div>
                                            <div class="font-bold text-xs text-white flex items-center gap-1.5">
                                                ${rp.name} <span class="text-[10px] text-[#38BDF8]">[${rp.role}]</span>
                                                ${rp.statPoints > 0 ? `<span class="text-[9px] px-1.5 bg-[#F3AF21] text-slate-950 rounded font-tech">+${rp.statPoints}</span>` : ''}
                                            </div>
                                            <div class="text-[11px] text-slate-400">Niv.${rp.level} • XP ${rp.xp}/${rp.xpMax}</div>
                                        </div>
                                    </div>
                                    ${!isStarter ? `
                                        <button onclick="promoteToStarter(event, ${idx})" class="px-2 py-1 rounded bg-emerald-600 hover:bg-emerald-500 text-[10px] font-bold text-white cursor-pointer" title="Échanger avec le titulaire sélectionné">
                                            Titulariser ⇄
                                        </button>
                                    ` : '<span class="text-[10px] text-[#F3AF21] font-tech">TITULAIRE</span>'}
                                </div>
                            `;
                        }).join('')}
                    </div>

                    <div class="lg:col-span-8 bg-[#071326]/85 rounded-xl border border-slate-800 p-4 sm:p-5">
                        <div class="flex flex-wrap items-start justify-between gap-4 pb-4 mb-4 border-b border-slate-800">
                            <div class="flex items-center gap-4">
                                <canvas id="locker-portrait" width="76" height="76" class="rounded-xl border-2 border-[#F3AF21]"></canvas>
                                <div>
                                    <div class="flex items-center gap-2 mb-1">
                                        <input id="input-player-name" type="text" value="${p.name}" maxlength="14" class="bg-slate-900 border border-slate-700 focus:border-[#38BDF8] rounded px-2.5 py-1 font-title text-lg font-bold text-white w-40 outline-none" />
                                        <select id="select-player-role" class="bg-slate-900 border border-slate-700 rounded px-2 py-1 text-xs font-bold text-[#38BDF8] outline-none">
                                            <option value="ATT" ${p.role === 'ATT' ? 'selected' : ''}>ATT (Attaquant)</option>
                                            <option value="MIL" ${p.role === 'MIL' ? 'selected' : ''}>MIL (Meneur)</option>
                                            <option value="DEF" ${p.role === 'DEF' ? 'selected' : ''}>DEF (Défenseur)</option>
                                            <option value="GAR" ${p.role === 'GAR' ? 'selected' : ''}>GAR (Gardien)</option>
                                        </select>
                                    </div>
                                    <p class="text-xs text-slate-400 italic">${p.bio}</p>
                                    <div class="text-[11px] text-[#F3AF21] mt-1">Affinité : ${p.affinity} • Niveau ${p.level} (XP ${p.xp}/${p.xpMax})</div>
                                </div>
                            </div>
                            <div class="text-right">
                                <div class="text-[11px] text-slate-400">Points de niveau</div>
                                <div class="font-tech text-2xl font-bold ${p.statPoints > 0 ? 'text-[#F3AF21]' : 'text-slate-600'}">${p.statPoints}</div>
                            </div>
                        </div>

                        <div class="grid grid-cols-2 sm:grid-cols-4 gap-2.5 mb-4">
                            ${statDefs.map(s => {
                                const bonus = eff[s.k] - p.stats[s.k];
                                return `
                                    <div class="bg-slate-900/90 p-2.5 rounded-lg border border-slate-800 flex items-center justify-between">
                                        <div>
                                            <div class="text-[10px] text-slate-400 uppercase">${s.label}</div>
                                            <div class="font-tech text-sm font-bold text-white">
                                                ${eff[s.k]} ${bonus > 0 ? `<span class="text-emerald-400 text-xs">(+${bonus})</span>` : ''}
                                            </div>
                                        </div>
                                        ${p.statPoints > 0 ? `
                                            <button onclick="upgradeStat('${s.k}', ${s.step})" class="w-7 h-7 rounded bg-[#F3AF21] hover:bg-amber-400 text-slate-950 font-bold text-sm cursor-pointer">+</button>
                                        ` : ''}
                                    </div>
                                `;
                            }).join('')}
                        </div>

                        <div class="mb-4">
                            <label class="block text-xs font-bold uppercase tracking-wider text-[#F3AF21] mb-1.5">Accessoire / Relique Équipé (1 max)</label>
                            <select id="select-player-acc" class="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-xs text-white outline-none">
                                <option value="">-- Aucun équipement --</option>
                                ${saveData.inventoryAccessories.map(accId => {
                                    const acc = ACCESSORIES_DB[accId];
                                    return acc ? `<option value="${accId}" ${p.accessory === accId ? 'selected' : ''}>${acc.name} (${acc.desc})</option>` : '';
                                }).join('')}
                            </select>
                        </div>

                        <div>
                            <label class="block text-xs font-bold uppercase tracking-wider text-[#38BDF8] mb-1.5">
                                Techniques Spéciales Équipées (${p.skills.length} / 4)
                            </label>
                            <div class="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-40 overflow-y-auto pr-1">
                                ${saveData.unlockedSkills.map(skId => {
                                    const sk = SKILLS_DB[skId];
                                    if (!sk) return '';
                                    const eq = p.skills.includes(skId);
                                    return `
                                        <button onclick="togglePlayerSkill('${skId}')" class="p-2 rounded-lg border text-left transition cursor-pointer ${
                                            eq ? 'border-[#38BDF8] bg-[#0F2A6B]/60' : 'border-slate-800 bg-slate-900/60 hover:border-slate-600'
                                        }">
                                            <div class="flex items-center justify-between">
                                                <span class="font-bold text-xs text-white">${eq ? '✓ ' : ''}${sk.name}</span>
                                                <span class="text-[10px] font-tech text-[#F3AF21]">${sk.cost} END</span>
                                            </div>
                                            <div class="text-[10px] text-slate-400 mt-0.5">${sk.desc}</div>
                                        </button>
                                    `;
                                }).join('')}
                            </div>
                        </div>
                    </div>
                </div>
            `;

            drawPortraitToCanvas(document.getElementById('locker-portrait'), p, saveData.primaryColor);

            document.getElementById('input-player-name').onchange = (e) => {
                const val = e.target.value.trim();
                if (val) { p.name = val; persistSave(); renderLockerTab('roster'); }
            };
            document.getElementById('select-player-role').onchange = (e) => {
                p.role = e.target.value; persistSave(); renderLockerTab('roster');
            };
            document.getElementById('select-player-acc').onchange = (e) => {
                p.accessory = e.target.value || null; sfx.bubble(); persistSave(); renderLockerTab('roster');
            };
        }

        window.selectRosterPlayer = (idx) => { selectedRosterIdx = idx; sfx.bubble(); renderLockerTab('roster'); };
        window.promoteToStarter = (e, benchIdx) => {
            e.stopPropagation();
            const targetStarterIdx = selectedRosterIdx < 6 ? selectedRosterIdx : 0;
            const temp = saveData.roster[targetStarterIdx];
            saveData.roster[targetStarterIdx] = saveData.roster[benchIdx];
            saveData.roster[benchIdx] = temp;
            selectedRosterIdx = targetStarterIdx;
            sfx.levelUp();
            persistSave();
            renderLockerTab('roster');
        };
        window.upgradeStat = (k, step) => {
            const p = saveData.roster[selectedRosterIdx];
            if (p.statPoints <= 0) return;
            p.stats[k] += step;
            p.statPoints--;
            sfx.levelUp();
            persistSave();
            renderLockerTab('roster');
        };
        window.togglePlayerSkill = (skId) => {
            const p = saveData.roster[selectedRosterIdx];
            const i = p.skills.indexOf(skId);
            if (i >= 0) p.skills.splice(i, 1);
            else if (p.skills.length < 4) p.skills.push(skId);
            sfx.bubble();
            persistSave();
            renderLockerTab('roster');
        };

        function renderTacticsSubTab(container) {
            container.innerHTML = `
                <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div class="bg-[#071326]/85 p-5 rounded-xl border border-slate-800 space-y-4">
                        <h3 class="font-title text-lg font-bold text-[#F3AF21]">Identité de la Légion</h3>
                        <div>
                            <label class="block text-xs text-slate-400 mb-1">Nom de votre Club</label>
                            <input id="club-name-input" type="text" value="${saveData.clubName}" maxlength="22" class="w-full bg-slate-900 border border-slate-700 focus:border-[#38BDF8] rounded-lg px-3 py-2 text-sm font-bold text-white outline-none" />
                        </div>
                        <div class="grid grid-cols-2 gap-3">
                            <div>
                                <label class="block text-xs text-slate-400 mb-1">Couleur de Tunique</label>
                                <input id="club-primary-color" type="color" value="${saveData.primaryColor}" class="w-full h-10 rounded cursor-pointer bg-slate-900 border border-slate-700" />
                            </div>
                            <div>
                                <label class="block text-xs text-slate-400 mb-1">Couleur d'Écusson</label>
                                <input id="club-accent-color" type="color" value="${saveData.accentColor}" class="w-full h-10 rounded cursor-pointer bg-slate-900 border border-slate-700" />
                            </div>
                        </div>
                    </div>

                    <div class="bg-[#071326]/85 p-5 rounded-xl border border-slate-800 space-y-4">
                        <h3 class="font-title text-lg font-bold text-[#38BDF8]">Formation & Consigne Collective</h3>
                        <div class="space-y-2">
                            ${Object.values(FORMATIONS).map(f => `
                                <button onclick="setFormation('${f.id}')" class="w-full p-3 rounded-lg border text-left transition cursor-pointer ${
                                    saveData.formation === f.id ? 'border-[#38BDF8] bg-[#0F2A6B]/65' : 'border-slate-800 bg-slate-900 hover:border-slate-600'
                                }">
                                    <div class="font-bold text-xs text-white">${f.name}</div>
                                    <div class="text-[11px] text-slate-400">${f.desc}</div>
                                </button>
                            `).join('')}
                        </div>
                        <div>
                            <label class="block text-xs text-slate-400 mb-1.5">Mentalité des Coéquipiers</label>
                            <div class="grid grid-cols-3 gap-2">
                                ${[
                                    { id: 'balanced', label: 'Équilibrée' },
                                    { id: 'attack', label: 'Appels Offensifs' },
                                    { id: 'defend', label: 'Bloc Défensif' }
                                ].map(m => `
                                    <button onclick="setMentality('${m.id}')" class="py-2 px-2 rounded-lg border text-xs font-bold cursor-pointer ${
                                        saveData.mentality === m.id ? 'border-[#F3AF21] bg-amber-950/50 text-[#F3AF21]' : 'border-slate-800 bg-slate-900 text-slate-400'
                                    }">${m.label}</button>
                                `).join('')}
                            </div>
                        </div>
                    </div>
                </div>
            `;

            document.getElementById('club-name-input').onchange = (e) => {
                if (e.target.value.trim()) { saveData.clubName = e.target.value.trim(); persistSave(); renderLockerTab('tactics'); }
            };
            document.getElementById('club-primary-color').onchange = (e) => { saveData.primaryColor = e.target.value; persistSave(); };
            document.getElementById('club-accent-color').onchange = (e) => { saveData.accentColor = e.target.value; persistSave(); };
        }
        window.setFormation = (id) => { saveData.formation = id; sfx.bubble(); persistSave(); renderLockerTab('tactics'); };
        window.setMentality = (id) => { saveData.mentality = id; sfx.bubble(); persistSave(); renderLockerTab('tactics'); };

        function renderMercatoSubTab(container) {
            const ownedIds = new Set(saveData.roster.map(p => p.id));
            const recruits = MERCATO_ARCHETYPES.filter(a => !ownedIds.has(a.id)).map(buildScaledMercatoRecruit);
            const avgLvl = getTeamAverageLevel();

            container.innerHTML = `
                <div class="mb-3 flex flex-wrap items-center justify-between gap-2">
                    <p class="text-xs text-slate-300">
                        Les recrues du Mercato s'étalonnent automatiquement autour du niveau moyen de votre équipe (<strong class="text-[#38BDF8]">NIV. ${avgLvl}</strong>).
                    </p>
                    <span class="font-tech text-sm font-bold text-[#F3AF21]">Trésorerie : ${saveData.denarii} Deniers</span>
                </div>
                ${recruits.length === 0 ? `<div class="p-8 text-center text-sm text-emerald-300">Tous les champions latins ont rejoint votre légion !</div>` : `
                    <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-3">
                        ${recruits.map(rec => {
                            const canBuy = saveData.denarii >= rec.price;
                            return `
                                <div class="bg-[#071326]/90 p-3 rounded-xl border border-slate-800 flex flex-col justify-between">
                                    <div>
                                        <div class="flex items-center justify-between mb-1">
                                            <span class="font-title font-bold text-sm text-white">${rec.name}</span>
                                            <span class="text-[10px] font-tech px-1.5 py-0.5 rounded bg-sky-950 text-[#38BDF8] border border-sky-700">${rec.role}</span>
                                        </div>
                                        <div class="text-[11px] font-tech text-[#F3AF21] mb-1.5">NIVEAU ${rec.level} • END ${rec.stats.END}</div>
                                        <p class="text-[11px] text-slate-400 mb-2 line-clamp-2">${rec.bio}</p>
                                        <div class="text-[10px] font-tech text-slate-300 bg-slate-900 p-2 rounded mb-3">
                                            VIT ${rec.stats.VIT} | TIR ${rec.stats.TIR} | PAS ${rec.stats.PAS}<br>
                                            DRI ${rec.stats.DRI} | TAC ${rec.stats.TAC} | ARR ${rec.stats.ARR}
                                        </div>
                                    </div>
                                    <button onclick="recruitPlayer('${rec.id}')" ${!canBuy ? 'disabled' : ''} class="btn-abyss w-full py-2 rounded-lg text-xs font-bold ${
                                        canBuy ? 'bg-[#F3AF21] hover:bg-amber-400 text-slate-950 cursor-pointer' : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                                    }">
                                        Recruter (${rec.price} D)
                                    </button>
                                </div>
                            `;
                        }).join('')}
                    </div>
                `}
            `;
        }
        window.recruitPlayer = (id) => {
            const arch = MERCATO_ARCHETYPES.find(a => a.id === id);
            if (!arch) return;
            const scaled = buildScaledMercatoRecruit(arch);
            if (saveData.denarii < scaled.price) return;
            saveData.denarii -= scaled.price;
            saveData.roster.push(scaled);
            sfx.levelUp();
            persistSave();
            renderLockerTab('mercato');
        };

        function renderArmorySubTab(container) {
            container.innerHTML = `
                <div class="grid grid-cols-1 lg:grid-cols-2 gap-6">
                    <div>
                        <h3 class="font-title text-base font-bold text-[#F3AF21] mb-3">Accessoires & Reliques Romaines</h3>
                        <div class="space-y-2.5">
                            ${Object.values(ACCESSORIES_DB).map(acc => {
                                const owned = saveData.inventoryAccessories.includes(acc.id);
                                const canBuy = saveData.denarii >= acc.price;
                                return `
                                    <div class="p-3 rounded-xl bg-[#071326]/90 border border-slate-800 flex items-center justify-between">
                                        <div>
                                            <div class="font-bold text-xs text-white">${acc.name}</div>
                                            <div class="text-[11px] text-emerald-400">${acc.desc}</div>
                                        </div>
                                        ${owned ? `<span class="text-xs font-tech text-emerald-400">POSSÉDÉ ✓</span>` : `
                                            <button onclick="buyAccessory('${acc.id}')" ${!canBuy ? 'disabled' : ''} class="btn-abyss px-3 py-1.5 rounded-lg text-xs font-bold ${
                                                canBuy ? 'bg-[#F3AF21] text-slate-950 cursor-pointer' : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                                            }">${acc.price} Deniers</button>
                                        `}
                                    </div>
                                `;
                            }).join('')}
                        </div>
                    </div>

                    <div>
                        <h3 class="font-title text-base font-bold text-[#38BDF8] mb-3">Parchemins de Techniques</h3>
                        <div class="space-y-2.5 max-h-[420px] overflow-y-auto pr-1">
                            ${Object.values(SKILLS_DB).map(sk => {
                                const owned = saveData.unlockedSkills.includes(sk.id);
                                const canBuy = saveData.denarii >= sk.price;
                                return `
                                    <div class="p-3 rounded-xl bg-[#071326]/90 border border-slate-800 flex items-center justify-between gap-2">
                                        <div>
                                            <div class="font-bold text-xs text-white">${sk.name} <span class="text-[#F3AF21] font-tech text-[10px]">(${sk.cost} END)</span></div>
                                            <div class="text-[11px] text-slate-400">${sk.desc}</div>
                                        </div>
                                        ${owned ? `<span class="text-xs font-tech text-[#38BDF8] shrink-0">APPRIS ✓</span>` : `
                                            <button onclick="buySkillScroll('${sk.id}')" ${!canBuy ? 'disabled' : ''} class="btn-abyss px-3 py-1.5 rounded-lg text-xs font-bold shrink-0 ${
                                                canBuy ? 'bg-[#38BDF8] text-slate-950 cursor-pointer' : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                                            }">${sk.price} Deniers</button>
                                        `}
                                    </div>
                                `;
                            }).join('')}
                        </div>
                    </div>
                </div>
            `;
        }
        window.buyAccessory = (id) => {
            const acc = ACCESSORIES_DB[id];
            if (!acc || saveData.denarii < acc.price) return;
            saveData.denarii -= acc.price;
            saveData.inventoryAccessories.push(id);
            sfx.levelUp();
            persistSave();
            renderLockerTab('armory');
        };
        window.buySkillScroll = (id) => {
            const sk = SKILLS_DB[id];
            if (!sk || saveData.denarii < sk.price) return;
            saveData.denarii -= sk.price;
            saveData.unlockedSkills.push(id);
            sfx.levelUp();
            persistSave();
            renderLockerTab('armory');
        };

        /**
         * ============================================================================
         * 6. MOTEUR DE MATCH 2.5D, CONTRÔLES MANETTE / TACTILE & CAMÉRA DYNAMIQUE
         * ============================================================================
         */
        const canvas = document.getElementById('arenaCanvas');
        const ctx = canvas.getContext('2d');
        const AW = 960;
        const AH = 580;

        let match = null;
        let matchAnimId = null;
        let keys = {};
        let clickTarget = null;
        let mouseArenaPos = { x: AW / 2, y: AH / 2 };
        let touchDirState = { up: false, down: false, left: false, right: false };

        // État manette Gamepad (détection des fronts montants pour les menus)
        let gpPrevButtons = [];
        let gpPrevDpad = { up: false, down: false, left: false, right: false };
        let gpStickVec = { x: 0, y: 0 };

        /**
         * Réinitialise proprement les entrées et vélocités parasites (anti-bogue déplacement)
         */
        function clearMovementState(zeroVelocities = false) {
            keys = {};
            clickTarget = null;
            touchDirState = { up: false, down: false, left: false, right: false };
            if (zeroVelocities && match) {
                match.players.forEach(p => {
                    p.vx = 0;
                    p.vy = 0;
                });
            }
        }

        // Dialogues scénarisés
        let dialogueQueue = [];
        let dialogueCallback = null;

        const isShown = (id) => !document.getElementById(id).classList.contains('hidden');

        function playStoryDialogues(lines, chapterTitle, stageLabel, onComplete) {
            dialogueQueue = [...lines];
            dialogueCallback = onComplete;
            document.getElementById('story-chapter-tag').textContent = chapterTitle;
            document.getElementById('story-stage-label').textContent = stageLabel;
            document.getElementById('story-dialogue-modal').classList.remove('hidden');
            advanceStoryDialogue();
        }

        function advanceStoryDialogue() {
            if (dialogueQueue.length === 0) {
                document.getElementById('story-dialogue-modal').classList.add('hidden');
                if (dialogueCallback) dialogueCallback();
                return;
            }
            const line = dialogueQueue.shift();
            sfx.bubble();
            document.getElementById('story-speaker-name').textContent = line.speaker;
            document.getElementById('story-dialogue-text').textContent = line.text;
            drawPortraitToCanvas(
                document.getElementById('story-speaker-canvas'),
                { hairColor: line.hair, skinColor: '#fed7aa', visorColor: line.side === 'home' ? '#38BDF8' : '#F3AF21' },
                line.side === 'home' ? saveData.primaryColor : '#be123c'
            );
        }
        document.getElementById('story-btn-next').onclick = advanceStoryDialogue;

        window.startChapterWithStory = (chapIdx) => {
            const chap = CAMPAIGN_CHAPTERS[chapIdx];
            launchMatch(chapIdx, 'adventure', true);
            match.state = 'dialogue';
            playStoryDialogues(chap.preDialogues, `${chap.roman} : ${chap.title}`, 'Avant-Match', () => {
                clearMovementState(true);
                match.state = 'playing';
                sfx.whistle();
                showFirstGuide('match', matchGuideSteps());
            });
        };

        /**
         * Gestionnaire unifié des directions tactiques (Croix Captain Tsubasa)
         */
        function triggerTacticalDirection(dir) {
            if (!match || match.state !== 'tactical') return;
            const subVisible = !document.getElementById('duel-step-sub').classList.contains('hidden');

            if (!subVisible) {
                // Menu principal du duel : Haut = Tirer, Gauche = Dribbler, Droite = Passe, Bas = Techniques
                if (dir === 'up') document.getElementById('act-shoot')?.click();
                else if (dir === 'left') document.getElementById('act-dribble')?.click();
                else if (dir === 'right') document.getElementById('act-pass')?.click();
                else if (dir === 'down') document.getElementById('act-skills')?.click();
            } else {
                // Sous-menu (Techniques spéciales ou Choix du Gardien)
                const subBtns = document.querySelectorAll('#duel-step-sub button[data-sub-dir]');
                for (const b of subBtns) {
                    if (b.dataset.subDir.split(' ').includes(dir) && !b.disabled) {
                        b.click();
                        break;
                    }
                }
            }
        }

        // Clavier pendant le match & menus
        window.addEventListener('keydown', (e) => {
            keys[e.code] = true;
            if (!match) return;

            // Pre-match and post-match dialogues (the latter runs while the match is 'ended').
            if (match.state === 'dialogue' || isShown('story-dialogue-modal')) {
                if (e.code === 'Space' || e.code === 'Enter') {
                    e.preventDefault();
                    advanceStoryDialogue();
                }
                return;
            }

            if (match.state === 'ended') {
                if (e.code === 'Space' || e.code === 'Enter') {
                    e.preventDefault();
                    document.getElementById('end-btn-continue')?.click();
                }
                return;
            }

            if (e.code === 'Escape' && match.state === 'pass_aim') {
                cancelPassAimMode();
                return;
            }

            if (match.state === 'tactical') {
                if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) {
                    e.preventDefault();
                }
                // Flèches directionnelles OU chiffres 1, 2, 3, 4
                if (e.code === 'ArrowUp' || e.code === 'KeyW' || e.code === 'KeyZ' || e.code === 'Digit1' || e.code === 'Numpad1') {
                    triggerTacticalDirection('up');
                } else if (e.code === 'ArrowLeft' || e.code === 'KeyA' || e.code === 'KeyQ' || e.code === 'Digit2' || e.code === 'Numpad2') {
                    triggerTacticalDirection('left');
                } else if (e.code === 'ArrowRight' || e.code === 'KeyD' || e.code === 'Digit3' || e.code === 'Numpad3') {
                    triggerTacticalDirection('right');
                } else if (e.code === 'ArrowDown' || e.code === 'KeyS' || e.code === 'Digit4' || e.code === 'Numpad4') {
                    triggerTacticalDirection('down');
                } else if (e.code === 'Escape' || e.code === 'Backspace') {
                    document.getElementById('drawer-back')?.click();
                }
                return;
            }

            if (match.state === 'pass_aim') {
                if (e.code === 'Enter' || e.code === 'Space') {
                    e.preventDefault();
                    executeMapPassAt(mouseArenaPos.x, mouseArenaPos.y, match.pendingPassSkill || null);
                }
                return;
            }

            if (match.state !== 'playing') return;

            if (e.code === 'Space') {
                e.preventDefault();
                openTacticalDock(false);
            } else if (e.code === 'KeyE') {
                changeControlledPlayerStrata(1);
            } else if (e.code === 'KeyR') {
                changeControlledPlayerStrata(-1);
            }
        });
        window.addEventListener('keyup', (e) => { keys[e.code] = false; });
        window.addEventListener('blur', () => clearMovementState(false));

        // Pad tactile mobile
        document.querySelectorAll('.touch-pad-btn').forEach(btn => {
            const d = btn.dataset.touchDir;
            btn.addEventListener('touchstart', (e) => { e.preventDefault(); touchDirState[d] = true; clickTarget = null; });
            btn.addEventListener('touchend', (e) => { e.preventDefault(); touchDirState[d] = false; });
            btn.addEventListener('touchcancel', () => { touchDirState[d] = false; });
        });
        document.getElementById('mobile-btn-pass').onclick = () => {
            if (match && match.state === 'playing' && match.ball.owner && match.ball.owner.team === 'home') {
                enterPassAimMode(null);
            }
        };
        document.getElementById('mobile-btn-tactics').onclick = () => {
            if (match && match.state === 'playing') openTacticalDock(false);
        };

        /**
         * Scrutation de la manette Gamepad (Xbox, PlayStation, Switch Pro, Steam Deck)
         */
        window.addEventListener('gamepadconnected', () => {
            document.getElementById('gamepad-status-badge').classList.remove('hidden');
            sfx.bubble();
        });
        window.addEventListener('gamepaddisconnected', () => {
            document.getElementById('gamepad-status-badge').classList.add('hidden');
        });

        /**
         * Every connected pad merged into one (a button pressed on any pad counts, the stick pushed furthest wins),
         * so that two people with two pads can both walk the menus. Pads in any slot count (Steam Deck, reconnection).
         */
        function mergedPad() {
            const pads = (navigator.getGamepads ? Array.from(navigator.getGamepads() || []) : []).filter(p => p && p.connected);
            if (!pads.length) return null;
            const buttons = [];
            const axes = [0, 0];
            pads.forEach(pad => {
                pad.buttons.forEach((b, i) => { buttons[i] = { pressed: Boolean((buttons[i] && buttons[i].pressed) || (b && b.pressed)) }; });
                [0, 1].forEach(i => { const v = pad.axes[i] || 0; if (Math.abs(v) > Math.abs(axes[i])) axes[i] = v; });
            });
            return { buttons, axes };
        }

        function pollGamepad(frames = 1) {
            const gp = mergedPad();
            if (!gp) {
                gpStickVec = { x: 0, y: 0 };
                gpPrevButtons = [];
                gpPrevDpad = { up: false, down: false, left: false, right: false };
                return;
            }
            document.getElementById('gamepad-status-badge').classList.remove('hidden');

            const isPressed = (idx) => Boolean(gp.buttons[idx] && gp.buttons[idx].pressed);
            const prevButtons = gpPrevButtons;
            const prevDir = gpPrevDpad;
            const justPressed = (idx) => isPressed(idx) && !prevButtons[idx];

            // Stick gauche + Croix directionnelle
            const rawX = gp.axes[0] || 0;
            const rawY = gp.axes[1] || 0;
            const axX = Math.abs(rawX) > 0.22 ? rawX : 0;
            const axY = Math.abs(rawY) > 0.22 ? rawY : 0;
            const dUp = isPressed(12);
            const dDown = isPressed(13);
            const dLeft = isPressed(14);
            const dRight = isPressed(15);
            // Menus and duel cross also accept a firm push of the stick.
            const dir = {
                up: dUp || rawY < -0.6,
                down: dDown || rawY > 0.6,
                left: dLeft || rawX < -0.6,
                right: dRight || rawX > 0.6
            };

            gpPrevButtons = gp.buttons.map(b => b.pressed);
            gpPrevDpad = dir;
            if (gpPrevButtons.some(Boolean) || Object.values(dir).some(Boolean)) inputKind = 'pad';

            // The common menu owns the pad while it is open.
            if (Salle.isOpen()) {
                gpStickVec = { x: 0, y: 0 };
                return;
            }

            gpStickVec = {
                x: axX !== 0 ? axX : (dRight ? 1 : (dLeft ? -1 : 0)),
                y: axY !== 0 ? axY : (dDown ? 1 : (dUp ? -1 : 0))
            };

            const just = {
                up: dir.up && !prevDir.up,
                down: dir.down && !prevDir.down,
                left: dir.left && !prevDir.left,
                right: dir.right && !prevDir.right
            };

            const inArena = match && match.state !== 'ended' && match.state !== 'dialogue' && !isShown('story-dialogue-modal');
            if (!inArena) {
                navigateMenusByPad(just, justPressed);
                return;
            }

            setPadFocus(null);
            if (match.state === 'tactical') {
                if (just.up) triggerTacticalDirection('up');
                if (just.left) triggerTacticalDirection('left');
                if (just.right) triggerTacticalDirection('right');
                if (just.down) triggerTacticalDirection('down');
                if (justPressed(1)) document.getElementById('drawer-back')?.click();
            } else if (match.state === 'pass_aim') {
                // Déplacer le viseur de passe avec le stick gauche
                mouseArenaPos.x = Math.max(50, Math.min(AW - 50, mouseArenaPos.x + gpStickVec.x * 9 * frames));
                mouseArenaPos.y = Math.max(40, Math.min(AH - 40, mouseArenaPos.y + gpStickVec.y * 9 * frames));
                if (justPressed(0)) executeMapPassAt(mouseArenaPos.x, mouseArenaPos.y, match.pendingPassSkill || null);
                else if (justPressed(1)) cancelPassAimMode();
            } else if (match.state === 'playing') {
                if (justPressed(3)) openTacticalDock(false); // Bouton Y / Triangle
                if (justPressed(4)) changeControlledPlayerStrata(-1); // LB -> Surface
                if (justPressed(5)) changeControlledPlayerStrata(1);  // RB -> Profond
                if (justPressed(0) && match.ball.owner && match.ball.owner.team === 'home') {
                    // Bouton A / Croix : ouvre le viseur de passe sur carte
                    const c = match.ball.owner;
                    mouseArenaPos = { x: Math.min(AW - 90, c.x + 140), y: c.y };
                    enterPassAimMode(null);
                }
            }
        }

        /**
         * Gamepad navigation for every screen outside the arena (title, team, shop, dialogues, results).
         */
        const PAD_COLORS = ['#0F2A6B', '#F3AF21', '#38BDF8', '#be123c', '#047857', '#6d28d9', '#c2410c', '#0f172a'];
        let padFocus = null;
        let padActive = false;
        let padContextKey = '';
        let padLastPoint = { x: 0, y: 0 };

        function getPadContext() {
            const byId = (id) => document.getElementById(id);
            if (isShown('story-dialogue-modal') && match) {
                return { key: 'story', roots: [byId('story-dialogue-modal')] };
            }
            if (match) {
                return isShown('match-end-modal') ? { key: 'end', roots: [byId('match-end-modal')] } : null;
            }
            const name = views.find(v => isShown(`view-${v}`));
            if (!name) return null;
            const back = { setup: 'setup-btn-back', locker: 'locker-btn-back', intro: 'intro-btn-skip' }[name];
            const first = { menu: 'menu-btn-adventure', intro: 'intro-btn-next' }[name];
            return {
                key: name,
                roots: [byId(`view-${name}`), byId('team-discovery-ribbon'), document.querySelector('body > header')],
                first: first ? byId(first) : null,
                back: back ? byId(back) : null
            };
        }

        function isPadUsable(el) {
            return Boolean(el && el.isConnected && !el.disabled && el.getClientRects().length);
        }

        function getPadCandidates(ctxPad) {
            return ctxPad.roots.flatMap(root =>
                Array.from(root.querySelectorAll('button, select, input[type="color"], [onclick]')).filter(isPadUsable));
        }

        function centerOf(el) {
            const r = el.getBoundingClientRect();
            return { x: r.left + r.width / 2 + window.scrollX, y: r.top + r.height / 2 + window.scrollY };
        }

        function setPadFocus(el) {
            if (padFocus && padFocus !== el) padFocus.classList.remove('gp-focus');
            padFocus = el;
            if (!el) return;
            el.classList.add('gp-focus');
            el.scrollIntoView({ block: 'nearest', inline: 'nearest' });
            padLastPoint = centerOf(el);
        }

        function nearestCandidate(list, point) {
            let best = list[0] || null;
            let bestD = Infinity;
            list.forEach(el => {
                const c = centerOf(el);
                const d = Math.hypot(c.x - point.x, c.y - point.y);
                if (d < bestD) { bestD = d; best = el; }
            });
            return best;
        }

        function movePadFocus(list, dir) {
            const from = centerOf(padFocus);
            let best = null;
            let bestScore = Infinity;
            list.forEach(el => {
                if (el === padFocus) return;
                const to = centerOf(el);
                const dx = to.x - from.x;
                const dy = to.y - from.y;
                const ahead = dir === 'up' ? -dy : (dir === 'down' ? dy : (dir === 'left' ? -dx : dx));
                if (ahead < 6) return;
                const aside = (dir === 'up' || dir === 'down') ? Math.abs(dx) : Math.abs(dy);
                const score = ahead + aside * 2.5;
                if (score < bestScore) { bestScore = score; best = el; }
            });
            if (best) setPadFocus(best);
        }

        function activatePadFocus() {
            const el = padFocus;
            if (!isPadUsable(el)) return;
            if (el.tagName === 'SELECT') {
                el.selectedIndex = (el.selectedIndex + 1) % el.options.length;
                el.dispatchEvent(new Event('change'));
            } else if (el.type === 'color') {
                const at = PAD_COLORS.findIndex(c => c.toLowerCase() === el.value.toLowerCase());
                el.value = PAD_COLORS[(at + 1) % PAD_COLORS.length].toLowerCase();
                el.dispatchEvent(new Event('change'));
            } else {
                el.click();
            }
        }

        function navigateMenusByPad(just, justPressed) {
            const ctxPad = getPadContext();
            if (!ctxPad) { setPadFocus(null); return; }
            const moved = ['up', 'down', 'left', 'right'].find(d => just[d]);
            const ok = justPressed(0);
            const back = justPressed(1);
            const tabStep = justPressed(5) ? 1 : (justPressed(4) ? -1 : 0);
            const any = Boolean(moved || ok || back || tabStep);
            if (!padActive && !any) return;

            const list = getPadCandidates(ctxPad);
            const wasActive = padActive;
            padActive = true;
            const sameScreen = ctxPad.key === padContextKey;
            if (!sameScreen || !list.includes(padFocus)) {
                // Same screen re-rendered: stay where we were. New screen: take its main button.
                const fallback = ctxPad.first || list[0] || null;
                setPadFocus(sameScreen && wasActive ? nearestCandidate(list, padLastPoint) : fallback);
                padContextKey = ctxPad.key;
            }

            if (back) {
                ctxPad.back?.click();
            } else if (tabStep && ctxPad.key === 'locker') {
                const tabs = Array.from(document.querySelectorAll('.locker-tab'));
                const at = tabs.findIndex(t => t.dataset.tab === activeLockerTab);
                tabs[(at + tabStep + tabs.length) % tabs.length].click();
            } else if (moved) {
                if (wasActive && sameScreen) movePadFocus(list, moved);
            } else if (ok && (wasActive || ctxPad.key === 'story' || ctxPad.key === 'end')) {
                // On a first press in a menu, only show the cursor.
                activatePadFocus();
            }
        }

        window.addEventListener('pointerdown', () => { padActive = false; setPadFocus(null); });

        let padClock = null;
        function gamepadLoop(now) {
            const frames = padClock === null ? 1 : Math.min(6, (now - padClock) / (1000 / 60));
            padClock = now;
            pollGamepad(frames);
            requestAnimationFrame(gamepadLoop);
        }
        requestAnimationFrame(gamepadLoop);

        document.getElementById('btn-z-up').onclick = () => changeControlledPlayerStrata(-1);
        document.getElementById('btn-z-down').onclick = () => changeControlledPlayerStrata(1);
        document.getElementById('btn-tactical-pause').onclick = () => {
            if (match && match.state === 'playing') openTacticalDock(false);
        };
        document.getElementById('btn-cancel-pass-aim').onclick = cancelPassAimMode;

        // Souris sur l'arène
        canvas.addEventListener('mousemove', (e) => {
            const rect = canvas.getBoundingClientRect();
            mouseArenaPos = {
                x: (e.clientX - rect.left) * (AW / rect.width),
                y: (e.clientY - rect.top) * (AH / rect.height)
            };
        });

        canvas.addEventListener('contextmenu', (e) => {
            e.preventDefault();
            if (!match || match.state !== 'playing') return;
            const rect = canvas.getBoundingClientRect();
            clickTarget = {
                x: (e.clientX - rect.left) * (AW / rect.width),
                y: (e.clientY - rect.top) * (AH / rect.height)
            };
            sfx.bubble();
        });

        canvas.addEventListener('click', (e) => {
            if (!match) return;
            const rect = canvas.getBoundingClientRect();
            const cx = (e.clientX - rect.left) * (AW / rect.width);
            const cy = (e.clientY - rect.top) * (AH / rect.height);
            mouseArenaPos = { x: cx, y: cy };

            if (match.state === 'pass_aim') {
                executeMapPassAt(cx, cy, match.pendingPassSkill || null);
                return;
            }

            if (match.state === 'playing') {
                const carrier = match.ball.owner;
                if (carrier && carrier.team === 'home') {
                    executeMapPassAt(cx, cy, null);
                } else {
                    clickTarget = { x: cx, y: cy };
                    sfx.bubble();
                }
            }
        });

        function getControlledPlayer() {
            if (!match) return null;
            if (match.ball.owner && match.ball.owner.team === 'home') {
                match.controlledPlayer = match.ball.owner;
                return match.ball.owner;
            }
            if (match.ball.flightData && match.ball.flightData.type === 'pass' && match.ball.flightData.to && match.ball.flightData.to.team === 'home') {
                match.controlledPlayer = match.ball.flightData.to;
                return match.ball.flightData.to;
            }
            let best = null;
            let bestD = 99999;
            match.players.forEach(p => {
                if (p.team === 'home' && p.role !== 'GAR') {
                    const d = Math.hypot(p.x - match.ball.x, p.y - match.ball.y);
                    if (d < bestD) { bestD = d; best = p; }
                }
            });
            match.controlledPlayer = best;
            return best;
        }

        function changeControlledPlayerStrata(delta) {
            if (!match || match.state !== 'playing') return;
            const p = getControlledPlayer();
            if (!p) return;
            const nextZ = Math.max(0, Math.min(2, p.strata + delta));
            if (nextZ !== p.strata) {
                p.strata = nextZ;
                sfx.depthShift(delta < 0);
                addMatchFloatingText(p.x, p.y - 26, `Strate : ${STRATA_NAMES[p.strata]}`, '#38BDF8');
            }
        }

        /**
         * Évaluation du viseur de passe sur la carte (Directe vs Profondeur)
         */
        function evaluatePassTargetOnMap(tx, ty, carrier, skill = null) {
            const mates = match.players.filter(p => p.team === 'home' && p.uid !== carrier.uid && p.role !== 'GAR');

            let hoveredMate = null;
            let minHoverDist = 48;
            for (const m of mates) {
                const zLift = (1 - m.strata) * 18;
                const d = Math.hypot(tx - m.x, ty - (m.y - zLift));
                if (d < minHoverDist) {
                    minHoverDist = d;
                    hoveredMate = m;
                }
            }

            if (hoveredMate) {
                const dist = Math.hypot(hoveredMate.x - carrier.x, hoveredMate.y - carrier.y);
                const strataDiff = Math.abs(hoveredMate.strata - carrier.strata);
                const netPas = Math.max(2, carrier.stats.PAS + (skill ? skill.bonusVal : 0) - Math.floor(dist / 100) - strataDiff * 2);
                return {
                    mode: 'direct',
                    receiver: hoveredMate,
                    targetX: hoveredMate.x,
                    targetY: hoveredMate.y,
                    netPas,
                    isThrough: false
                };
            }

            // Passe en profondeur dans l'espace libre
            let bestRunner = mates[0];
            let bestScore = -99999;
            for (const m of mates) {
                const dToSpot = Math.hypot(tx - m.x, ty - m.y);
                const forwardBonus = (m.x - carrier.x) * 0.25;
                const score = -dToSpot + forwardBonus;
                if (score > bestScore) {
                    bestScore = score;
                    bestRunner = m;
                }
            }

            const dist = Math.hypot(tx - carrier.x, ty - carrier.y);
            const netPas = Math.max(2, carrier.stats.PAS + (skill ? skill.bonusVal : 0) - Math.floor(dist / 105));
            return {
                mode: 'through',
                receiver: bestRunner,
                targetX: tx,
                targetY: ty,
                netPas,
                isThrough: true
            };
        }

        function enterPassAimMode(skill = null) {
            const carrier = match.ball.owner;
            if (!carrier || carrier.team !== 'home') return;
            clearMovementState(false);
            match.state = 'pass_aim';
            match.pendingPassSkill = skill;
            document.getElementById('tactical-dock').classList.add('hidden');
            document.getElementById('pass-aim-banner').classList.remove('hidden');
            canvas.style.cursor = 'crosshair';
            sfx.bubble();
        }

        function cancelPassAimMode() {
            if (!match || match.state !== 'pass_aim') return;
            clearMovementState(false);
            match.pendingPassSkill = null;
            document.getElementById('pass-aim-banner').classList.add('hidden');
            canvas.style.cursor = 'default';
            match.state = 'playing';
        }

        function executeMapPassAt(tx, ty, skill = null) {
            const carrier = match.ball.owner;
            if (!carrier) return;

            clearMovementState(false);
            if (skill) carrier.end = Math.max(0, carrier.end - skill.cost);
            document.getElementById('pass-aim-banner').classList.add('hidden');
            document.getElementById('tactical-dock').classList.add('hidden');
            canvas.style.cursor = 'default';

            const plan = evaluatePassTargetOnMap(tx, ty, carrier, skill);
            const rolledPas = rollBlitzStat(plan.netPas);

            // Synchronisation immédiate de la strate Z du receveur et verrouillage de l'appel
            if (plan.receiver) {
                plan.receiver.strata = carrier.strata;
                plan.receiver.receivingTarget = { x: plan.targetX, y: plan.targetY };
            }

            sfx.bubble();
            match.ball.owner = null;
            match.ball.strata = carrier.strata;
            match.ball.flightData = {
                type: 'pass',
                isThrough: plan.isThrough,
                from: carrier,
                to: plan.receiver,
                targetX: plan.targetX,
                targetY: plan.targetY,
                power: rolledPas,
                skill,
                checked: new Set()
            };

            if (plan.isThrough && plan.receiver) {
                addMatchFloatingText(plan.receiver.x, plan.receiver.y - 24, `APPEL EN PROFONDEUR !`, '#F3AF21');
            }
            match.state = 'ball_flight';
            match.pendingPassSkill = null;
        }

        /**
         * Initialisation d'un match
         */
        window.launchMatch = (chapIdx, modeType, skipWhistle = false) => {
            if (!skipWhistle) sfx.whistle();
            clearMovementState(false);
            const chap = CAMPAIGN_CHAPTERS[chapIdx];
            const formCoords = FORMATIONS[saveData.formation].coords;

            let homePlayers = saveData.roster.slice(0, 6).map((rp, i) => {
                const eff = getEffectiveStats(rp);
                return {
                    uid: `home_${i}`,
                    rosterIdx: i,
                    num: rp.num,
                    level: rp.level,
                    team: 'home',
                    name: rp.name,
                    role: rp.role,
                    hairColor: rp.hairColor,
                    skinColor: rp.skinColor,
                    visorColor: rp.visorColor,
                    stats: eff,
                    maxEnd: eff.END,
                    end: eff.END,
                    skills: [...rp.skills],
                    x: formCoords[i].x,
                    y: formCoords[i].y,
                    homeX: formCoords[i].x,
                    homeY: formCoords[i].y,
                    strata: 1,
                    vx: 0, vy: 0,
                    stunTimer: 0,
                    poisonTimer: 0,
                    receivingTarget: null,
                    matchXP: 0
                };
            });
            const standIn = ensureSingleKeeper(homePlayers);

            const awayForm = [
                { x: 610, y: 185 }, { x: 610, y: 395 }, { x: 665, y: 290 },
                { x: 765, y: 180 }, { x: 765, y: 400 }, { x: 855, y: 290 }
            ];
            const awayPlayers = chap.enemies.map((ep, i) => ({
                uid: `away_${i}`,
                num: ep.num,
                level: ep.lvl || 1,
                team: 'away',
                name: ep.name,
                role: ep.role,
                hairColor: ep.hairColor,
                skinColor: '#fed7aa',
                visorColor: '#F3AF21',
                stats: { ...ep.stats },
                baseStats: ep.stats,
                maxEnd: ep.stats.END,
                end: ep.stats.END,
                skills: [...ep.skills],
                x: awayForm[i].x,
                y: awayForm[i].y,
                homeX: awayForm[i].x,
                homeY: awayForm[i].y,
                strata: 1,
                vx: 0, vy: 0,
                stunTimer: 0,
                poisonTimer: 0,
                receivingTarget: null
            }));

            const starter = homePlayers.find(p => p.role === 'MIL') || homePlayers[0];

            match = {
                state: 'playing',
                chapIdx,
                chap,
                modeType,
                level: Salle.difficulty(), // easiest difficulty actually played, for the records
                half: 1,
                clock: 0,
                scoreHome: 0,
                scoreAway: 0,
                controlledPlayer: starter,
                players: [...homePlayers, ...awayPlayers],
                ball: {
                    x: starter.x,
                    y: starter.y,
                    strata: 1,
                    owner: starter,
                    flightData: null,
                    reboundArrow: null
                },
                camera: { zoom: 1, x: AW / 2, y: AH / 2 },
                goalNetShake: { side: null, timer: 0 },
                slowMoTimer: 0,
                duelCooldown: 75,
                pendingPassSkill: null,
                guideHold: 0,
                bubbles: Array.from({ length: 40 }, () => ({
                    x: Math.random() * AW,
                    y: Math.random() * AH,
                    r: 1.5 + Math.random() * 4,
                    vy: -0.35 - Math.random() * 0.75,
                    layer: Math.random()
                })),
                particles: [],
                floatingLogs: [],
                timers: [],
                bannerTimer: null
            };
            applyDifficulty();
            if (standIn) addMatchFloatingText(AW / 2, AH * 0.3, `Aucun gardien titulaire : ${standIn.name} garde la cage !`, '#F3AF21');
            dialogueQueue = [];
            dialogueCallback = null;
            document.getElementById('story-dialogue-modal').classList.add('hidden');
            canvas.style.cursor = 'default';

            switchView('match');
            document.getElementById('hud-home-name').textContent = saveData.clubName.toUpperCase();
            document.getElementById('hud-home-dot').style.background = saveData.primaryColor;
            document.getElementById('hud-away-name').textContent = chap.enemyName.toUpperCase();
            document.getElementById('hud-away-dot').style.background = chap.enemyColor;

            document.getElementById('tactical-dock').classList.add('hidden');
            document.getElementById('pass-aim-banner').classList.add('hidden');
            document.getElementById('shot-outcome-banner').classList.add('hidden');
            document.getElementById('tsubasa-clash-overlay').classList.add('hidden');
            document.getElementById('match-end-modal').classList.add('hidden');
            updateMatchHUD();

            if (matchAnimId) cancelAnimationFrame(matchAnimId);
            loopLast = null;
            loopLag = 0;
            drawArena25D();
            matchAnimId = requestAnimationFrame(matchLoop);
            // The adventure shows it after the pre-match dialogue instead.
            if (!skipWhistle) showFirstGuide('match', matchGuideSteps());
        };

        /**
         * Exactly one goalkeeper per team: without any, a shot on goal would never be resolved.
         * Roster roles are left untouched, this only affects the current match.
         * Returns the stand-in when nobody among the starters was a goalkeeper.
         */
        function ensureSingleKeeper(team) {
            const keepers = team.filter(p => p.role === 'GAR');
            if (keepers.length === 1) return null;
            const pool = keepers.length ? keepers : team;
            const keeper = pool.reduce((best, p) => (p.stats.ARR >= best.stats.ARR ? p : best));
            keepers.forEach(p => { if (p !== keeper) p.role = 'DEF'; });
            if (keepers.length) return null;
            keeper.role = 'GAR';
            const goalSlot = team[team.length - 1];
            ['x', 'y', 'homeX', 'homeY'].forEach(k => { [keeper[k], goalSlot[k]] = [goalSlot[k], keeper[k]]; });
            return keeper;
        }

        // Difficulty only changes the opponent's stats; 'normal' keeps the original values.
        const DIFFICULTY_FACTOR = { facile: 0.88, normal: 1, difficile: 1.12 };

        function applyDifficulty() {
            if (!match) return;
            const factor = DIFFICULTY_FACTOR[Salle.difficulty()] || 1;
            match.players.filter(p => p.team === 'away').forEach(p => {
                Object.entries(p.baseStats).forEach(([k, v]) => {
                    if (k !== 'END') p.stats[k] = Math.max(1, Math.round(v * factor));
                });
            });
        }

        /**
         * Records of the common menu, fed by finished matches only (an abandoned match counts for nothing).
         * A match counts at the easiest difficulty it was actually played on.
         */
        const LEVELS = ['facile', 'normal', 'difficile'];
        const LEVEL_LABELS = { facile: 'Facile', normal: 'Normal', difficile: 'Difficile' };

        function easierLevel(a, b) {
            return LEVELS.indexOf(a) <= LEVELS.indexOf(b) ? a : b;
        }

        // Returns a short note for each record beaten by this match.
        function recordMatchResult(won, draw) {
            const beaten = [];
            const margin = match.scoreHome - match.scoreAway;
            Salle.add(won ? 'wins' : (draw ? 'draws' : 'losses'));
            Salle.add('goals', match.scoreHome);
            if (won) {
                Salle.add(`wins_${match.level}`);
                if (Salle.best(`margin_${match.level}`, margin)) {
                    beaten.push(`Plus large victoire en ${LEVEL_LABELS[match.level]} : +${margin}`);
                }
            }
            const streak = won || draw ? Salle.add('streak') : Salle.set('streak', 0);
            if (Salle.best('streak_best', streak) && streak > 1) beaten.push(`${streak} matchs sans défaite`);
            return beaten;
        }

        function listRecords() {
            const wins = Salle.stat('wins');
            const draws = Salle.stat('draws');
            const losses = Salle.stat('losses');
            const played = wins + draws + losses;
            const cups = Salle.stat('cups');
            const streak = Salle.stat('streak_best');
            const join = values => values.join(' / ');
            return [
                ['Victoires / nuls / défaites', played ? join([wins, draws, losses]) : '-'],
                ['Victoires en facile / normal / difficile', played ? join(LEVELS.map(l => Salle.stat(`wins_${l}`))) : '-'],
                ['Buts marqués', played ? Salle.stat('goals') : '-'],
                ['Plus large victoire en facile / normal / difficile', played
                    ? join(LEVELS.map(l => Salle.stat(`margin_${l}`) ? `+${Salle.stat(`margin_${l}`)}` : '-'))
                    : '-'],
                ['Plus longue série sans défaite', streak ? `${streak} match${streak > 1 ? 's' : ''}` : '-'],
                ['Coupes des Abysses gagnées', cups || '-'],
                ['Coupes gagnées en difficile', Salle.stat('cups_difficile') || '-']
            ];
        }

        // Timers counted in game time: they freeze with the game and die with the match.
        const STEP_MS = 1000 / 60;

        function matchDelay(ms, fn) {
            const timer = { ms, fn };
            match.timers.push(timer);
            return timer;
        }

        function tickMatchTimers() {
            const due = [];
            match.timers = match.timers.filter(timer => {
                timer.ms -= STEP_MS;
                if (timer.ms > 0) return true;
                due.push(timer);
                return false;
            });
            due.forEach(timer => timer.fn());
        }

        function abandonMatch() {
            if (matchAnimId) cancelAnimationFrame(matchAnimId);
            matchAnimId = null;
            match = null;
            dialogueQueue = [];
            dialogueCallback = null;
            clearMovementState(false);
            ['tactical-dock', 'pass-aim-banner', 'shot-outcome-banner', 'tsubasa-clash-overlay', 'match-end-modal', 'story-dialogue-modal']
                .forEach(id => document.getElementById(id).classList.add('hidden'));
            canvas.style.cursor = 'default';
        }

        // A finished match is already saved: only an unfinished one needs a confirmation.
        function confirmAbandon() {
            if (!match || match.state === 'ended') return Promise.resolve(true);
            return Salle.confirm('Abandonner le match en cours ?\nNi score, ni XP, ni Deniers ne seront enregistrés.',
                { ok: 'Abandonner', cancel: 'Continuer le match' });
        }

        function resetPositionsAfterGoal(kickoffTeam) {
            clearMovementState(true);
            match.players.forEach(p => {
                p.x = p.homeX;
                p.y = p.homeY;
                p.strata = 1;
                p.vx = 0; p.vy = 0;
                p.stunTimer = 0;
                p.receivingTarget = null;
            });
            const starter = match.players.find(p => p.team === kickoffTeam && p.role === 'MIL')
                || match.players.find(p => p.team === kickoffTeam);
            match.ball.owner = starter;
            match.ball.x = starter.x;
            match.ball.y = starter.y;
            match.ball.strata = 1;
            match.ball.flightData = null;
            match.ball.reboundArrow = null;
            match.duelCooldown = 95;
        }

        function addMatchFloatingText(x, y, text, color = '#F3AF21') {
            match.floatingLogs.push({ x, y, text, color, life: 78 });
        }

        function spawnWaterParticles(x, y, color, count = 14) {
            for (let i = 0; i < count; i++) {
                const a = Math.random() * Math.PI * 2;
                const sp = 0.8 + Math.random() * 2.8;
                match.particles.push({
                    x, y,
                    vx: Math.cos(a) * sp,
                    vy: Math.sin(a) * sp,
                    r: 2 + Math.random() * 3.5,
                    color,
                    life: 32 + Math.random() * 18
                });
            }
        }

        /**
         * Bannière grand format de dénouement de tir (But / Arrêt Capté / Ballon Repoussé)
         */
        function showShotOutcomeBanner(type, tag, title, subtitle) {
            const el = document.getElementById('shot-outcome-banner');
            const tagEl = document.getElementById('shot-outcome-tag');
            const titleEl = document.getElementById('shot-outcome-title');
            const subEl = document.getElementById('shot-outcome-sub');

            if (match.bannerTimer) match.timers = match.timers.filter(t => t !== match.bannerTimer);

            if (type === 'goal') {
                el.className = 'pointer-events-none absolute top-4 left-1/2 -translate-x-1/2 w-[92%] max-w-2xl rounded-2xl px-5 py-3.5 text-center shadow-2xl border-2 border-[#F3AF21] bg-gradient-to-r from-amber-950/95 via-[#0F2A6B]/95 to-amber-950/95 z-30';
                tagEl.className = 'text-[11px] font-tech uppercase tracking-widest text-amber-200 mb-0.5';
                titleEl.className = 'font-title text-2xl sm:text-3xl font-black tracking-wide text-[#F3AF21]';
            } else if (type === 'catch') {
                el.className = 'pointer-events-none absolute top-4 left-1/2 -translate-x-1/2 w-[92%] max-w-2xl rounded-2xl px-5 py-3.5 text-center shadow-2xl border-2 border-[#38BDF8] bg-gradient-to-r from-sky-950/95 via-[#071326]/95 to-sky-950/95 z-30';
                tagEl.className = 'text-[11px] font-tech uppercase tracking-widest text-sky-300 mb-0.5';
                titleEl.className = 'font-title text-xl sm:text-3xl font-black tracking-wide text-[#38BDF8]';
            } else {
                el.className = 'pointer-events-none absolute top-4 left-1/2 -translate-x-1/2 w-[92%] max-w-2xl rounded-2xl px-5 py-3.5 text-center shadow-2xl border-2 border-orange-400 bg-gradient-to-r from-orange-950/95 via-[#071326]/95 to-orange-950/95 z-30';
                tagEl.className = 'text-[11px] font-tech uppercase tracking-widest text-orange-300 mb-0.5';
                titleEl.className = 'font-title text-xl sm:text-3xl font-black tracking-wide text-orange-300';
            }

            tagEl.textContent = tag;
            titleEl.textContent = title;
            subEl.textContent = subtitle;
            el.classList.remove('hidden');

            match.bannerTimer = matchDelay(2600, () => {
                el.classList.add('hidden');
            });
        }

        /**
         * ============================================================================
         * 7. BANDEAU TACTIQUE EN CROIX STYLE CAPTAIN TSUBASA (⬆️ ⬅️ ➡️ ⬇️ + 1/2/3/4)
         * ============================================================================
         */
        function getEngagedOpponents(carrier) {
            const oppTeam = carrier.team === 'home' ? 'away' : 'home';
            return match.players.filter(p =>
                p.team === oppTeam &&
                p.role !== 'GAR' &&
                p.stunTimer <= 0 &&
                Math.abs(p.strata - carrier.strata) <= 1 &&
                Math.hypot(p.x - carrier.x, p.y - carrier.y) < 58
            );
        }

        function openTacticalDock(isForced, engaged = []) {
            const carrier = match.ball.owner;
            if (!carrier) return;

            // The player can only give orders to his own carrier; the opponent acts when he is engaged.
            if (carrier.team === 'away' && !isForced) {
                addMatchFloatingText(carrier.x, carrier.y - 40, 'BALLON ADVERSE : ALLEZ AU CONTACT !', '#fb7185');
                return;
            }

            clearMovementState(true);

            if (carrier.team === 'away') {
                resolveAITacticalTurn(carrier, engaged);
                return;
            }

            // A manual order faces the same markers as a forced encounter.
            if (!isForced) engaged = getEngagedOpponents(carrier);

            match.state = 'tactical';
            if (isForced) sfx.encounter();

            const dock = document.getElementById('tactical-dock');
            const actionsRow = document.getElementById('duel-step-actions');
            const subRow = document.getElementById('duel-step-sub');

            dock.classList.remove('hidden');
            actionsRow.classList.remove('hidden');
            subRow.classList.add('hidden');

            document.getElementById('duel-tag').textContent = isForced ? 'RENCONTRE !' : 'ORDRE TACTIQUE';
            document.getElementById('duel-title').textContent = `${carrier.name} (${carrier.role})`;
            document.getElementById('duel-actor-end').textContent = `END ${Math.floor(carrier.end)}/${carrier.maxEnd} • ${STRATA_NAMES[carrier.strata]}`;

            document.getElementById('duel-opponents-inline').textContent = engaged.length > 0
                ? `vs ${engaged.map(o => `${o.name} (TAC ${o.stats.TAC})`).join(', ')}`
                : 'Champ libre';

            // Disposition en Croix Directionnelle Captain Tsubasa :
            // Haut [⬆️ / 1] = TIRER | Gauche [⬅️ / 2] = DRIBBLER | Droite [➡️ / 3] = PASSE | Bas [⬇️ / 4] = TECHNIQUES
            actionsRow.innerHTML = `
                <div></div>
                <button id="act-shoot" class="btn-abyss p-2 rounded-xl bg-amber-950/90 hover:bg-amber-900 border-2 border-[#F3AF21]/80 text-left cursor-pointer shadow-lg">
                    <div class="flex items-center justify-between">
                        <span class="font-title font-bold text-xs text-[#F3AF21]">⬆️ TIRER AU BUT</span>
                        <span class="px-1.5 py-0.2 rounded bg-[#F3AF21] text-slate-950 font-tech text-[10px] font-black">1</span>
                    </div>
                    <div class="text-[10px] text-slate-300 mt-0.5">TIR <strong>${carrier.stats.TIR}</strong> • Caméra Couloir & Cage</div>
                </button>
                <div></div>

                <button id="act-dribble" class="btn-abyss p-2 rounded-xl bg-sky-950/90 hover:bg-sky-900 border-2 border-[#38BDF8]/80 text-left cursor-pointer shadow-lg">
                    <div class="flex items-center justify-between">
                        <span class="font-title font-bold text-xs text-[#38BDF8]">⬅️ DRIBBLER</span>
                        <span class="px-1.5 py-0.2 rounded bg-[#38BDF8] text-slate-950 font-tech text-[10px] font-black">2</span>
                    </div>
                    <div class="text-[10px] text-slate-300 mt-0.5">DRI <strong>${carrier.stats.DRI}</strong> • Percer le marquage</div>
                </button>

                <div class="flex flex-col items-center justify-center text-center py-1">
                    <div class="w-10 h-10 rounded-full bg-[#071326] border border-[#F3AF21]/50 flex items-center justify-center text-[#F3AF21] font-tech text-xs shadow-inner">
                        ✚
                    </div>
                    <span class="text-[9px] font-tech text-slate-400 mt-0.5">CROIX / 1-4</span>
                </div>

                <button id="act-pass" class="btn-abyss p-2 rounded-xl bg-emerald-950/90 hover:bg-emerald-900 border-2 border-emerald-400/80 text-left cursor-pointer shadow-lg">
                    <div class="flex items-center justify-between">
                        <span class="font-title font-bold text-xs text-emerald-300">➡️ PASSE CARTE</span>
                        <span class="px-1.5 py-0.2 rounded bg-emerald-400 text-slate-950 font-tech text-[10px] font-black">3</span>
                    </div>
                    <div class="text-[10px] text-slate-300 mt-0.5">PAS <strong>${carrier.stats.PAS}</strong> • Directe / Profondeur</div>
                </button>

                <div></div>
                <button id="act-skills" class="btn-abyss p-2 rounded-xl bg-indigo-950/90 hover:bg-indigo-900 border-2 border-indigo-400/80 text-left cursor-pointer shadow-lg">
                    <div class="flex items-center justify-between">
                        <span class="font-title font-bold text-xs text-indigo-300">⬇️ TECHNIQUES</span>
                        <span class="px-1.5 py-0.2 rounded bg-indigo-400 text-slate-950 font-tech text-[10px] font-black">4</span>
                    </div>
                    <div class="text-[10px] text-slate-300 mt-0.5">${carrier.skills.length} technique(s) spéciale(s)</div>
                </button>
                <div></div>
            `;

            document.getElementById('act-dribble').onclick = () => {
                dock.classList.add('hidden');
                clearMovementState(true);
                if (engaged.length === 0) {
                    match.state = 'playing';
                } else {
                    resolveDribbleDuel(carrier, engaged, null);
                }
            };
            document.getElementById('act-pass').onclick = () => enterPassAimMode(null);
            document.getElementById('act-shoot').onclick = () => {
                dock.classList.add('hidden');
                clearMovementState(true);
                resolveShotAction(carrier, engaged, null);
            };
            document.getElementById('act-skills').onclick = () => openSkillsDrawer(carrier, engaged);
            showFirstGuide('duel', duelGuideSteps());
        }

        const CARRIER_SKILL_CATS = ['TIR', 'DRI', 'PAS'];

        function openSkillsDrawer(carrier, engaged) {
            const avail = carrier.skills.map(id => SKILLS_DB[id]).filter(Boolean);
            const dirMeta = [
                { dir: 'up', arrow: '⬆️', num: '1' },
                { dir: 'left', arrow: '⬅️', num: '2' },
                { dir: 'right', arrow: '➡️', num: '3' },
                { dir: 'down', arrow: '⬇️', num: '4' }
            ];

            document.getElementById('duel-step-actions').classList.add('hidden');
            const sub = document.getElementById('duel-step-sub');
            sub.classList.remove('hidden');

            sub.innerHTML = `
                <div class="flex items-center justify-between mb-2">
                    <span class="font-title text-xs font-bold text-[#F3AF21]">Techniques Spéciales (Croix Directionnelle ou 1-4) :</span>
                    <button id="drawer-back" class="text-xs text-slate-300 hover:text-white underline cursor-pointer">← Retour [Échap / B]</button>
                </div>
                <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2">
                    ${avail.map((sk, idx) => {
                        const usable = CARRIER_SKILL_CATS.includes(sk.cat);
                        const ok = usable && carrier.end >= sk.cost;
                        const dm = dirMeta[idx] || dirMeta[0];
                        return `
                            <button data-sub-dir="${dm.dir}" onclick="triggerDockSkill('${sk.id}')" ${!ok ? 'disabled' : ''} class="btn-abyss p-2 rounded-xl border text-left ${
                                ok ? 'bg-[#0F2A6B]/90 border-[#F3AF21]/75 hover:border-[#F3AF21] cursor-pointer'
                                   : 'bg-slate-950/60 border-slate-800 opacity-50 cursor-not-allowed'
                            }">
                                <div class="flex items-center justify-between">
                                    <span class="font-bold text-xs text-[#F3AF21] truncate">${dm.arrow} ${sk.name}</span>
                                    <span class="text-[10px] font-tech text-white shrink-0 ml-1">[${dm.num}] ${sk.cost} END</span>
                                </div>
                                <div class="text-[10px] text-slate-300 mt-0.5 truncate">${usable ? sk.desc : 'Technique de défense : pas avec le ballon.'}</div>
                            </button>
                        `;
                    }).join('')}
                </div>
            `;

            document.getElementById('drawer-back').onclick = () => {
                sub.classList.add('hidden');
                document.getElementById('duel-step-actions').classList.remove('hidden');
            };

            window.triggerDockSkill = (skId) => {
                const sk = SKILLS_DB[skId];
                if (!sk || !CARRIER_SKILL_CATS.includes(sk.cat) || carrier.end < sk.cost) return;

                if (sk.cat === 'PAS') {
                    enterPassAimMode(sk);
                    return;
                }

                carrier.end = Math.max(0, carrier.end - sk.cost);
                document.getElementById('tactical-dock').classList.add('hidden');
                clearMovementState(true);

                if (sk.cat === 'DRI') resolveDribbleDuel(carrier, engaged, sk);
                else if (sk.cat === 'TIR') resolveShotAction(carrier, engaged, sk);
            };
        }

        function rollBlitzStat(val) {
            return Math.max(1, Math.round(val * (0.78 + Math.random() * 0.48)));
        }

        function playTsubasaClashCinematic(opts, onFinish) {
            match.state = 'clash';
            sfx.special();

            const overlay = document.getElementById('tsubasa-clash-overlay');
            document.getElementById('clash-subtitle').textContent = opts.subtitle;
            document.getElementById('clash-skill-title').textContent = opts.title;
            document.getElementById('clash-element-tag').textContent = opts.aura || 'Duel Subaquatique';

            document.getElementById('clash-left-name').textContent = opts.leftActor.name;
            document.getElementById('clash-left-stat-label').textContent = opts.leftLabel;
            document.getElementById('clash-right-name').textContent = opts.rightActor.name;
            document.getElementById('clash-right-stat-label').textContent = opts.rightLabel;
            document.getElementById('clash-verdict').textContent = '';

            drawPortraitToCanvas(
                document.getElementById('clash-left-portrait'),
                opts.leftActor,
                opts.leftActor.team === 'home' ? saveData.primaryColor : match.chap.enemyColor
            );
            drawPortraitToCanvas(
                document.getElementById('clash-right-portrait'),
                opts.rightActor,
                opts.rightActor.team === 'home' ? saveData.primaryColor : match.chap.enemyColor
            );

            overlay.classList.remove('hidden');

            const leftEl = document.getElementById('clash-left-val');
            const rightEl = document.getElementById('clash-right-val');
            const totalSteps = 16;

            for (let step = 1; step <= totalSteps; step++) {
                matchDelay(38 * step, () => {
                    const ratio = step / totalSteps;
                    leftEl.textContent = Math.round(opts.leftTarget * ratio);
                    rightEl.textContent = Math.round(opts.rightTarget * ratio);

                    if (step === totalSteps) {
                        sfx.impact();
                        document.getElementById('clash-verdict').textContent = opts.verdictText;
                        matchDelay(880, () => {
                            overlay.classList.add('hidden');
                            onFinish();
                        });
                    }
                });
            }
        }

        function resolveDribbleDuel(carrier, opponents, skill) {
            const driPower = rollBlitzStat(carrier.stats.DRI + (skill ? skill.bonusVal : 0));
            const mainOpp = opponents[0];
            if (!mainOpp) { match.state = 'playing'; return; }

            let oppSkill = null;
            if (mainOpp.team === 'away' && mainOpp.skills.includes('tacle_torpille') && mainOpp.end >= 16 && Math.random() < 0.4) {
                oppSkill = SKILLS_DB.tacle_torpille;
                mainOpp.end -= oppSkill.cost;
            }
            const tacPower = rollBlitzStat(mainOpp.stats.TAC + (oppSkill ? oppSkill.bonusVal : 0));
            const success = driPower >= tacPower;

            const finishDribble = () => {
                clearMovementState(true);
                if (success) {
                    opponents.forEach(o => { o.stunTimer = 125; });
                    if (carrier.team === 'home') carrier.matchXP += 18;
                    spawnWaterParticles(carrier.x, carrier.y, '#38BDF8', 14);
                    addMatchFloatingText(carrier.x, carrier.y - 24, `DRIBBLE OK (${driPower} vs ${tacPower})`, '#38BDF8');
                    match.state = 'playing';
                    match.duelCooldown = 95;
                } else {
                    if (oppSkill && oppSkill.effect === 'stun') carrier.stunTimer = 125;
                    if (mainOpp.team === 'home') mainOpp.matchXP += 20;
                    spawnWaterParticles(mainOpp.x, mainOpp.y, '#f43f5e', 16);
                    addMatchFloatingText(mainOpp.x, mainOpp.y - 24, `TACLE RÉUSSI ! (${tacPower} vs ${driPower})`, '#fb7185');
                    match.ball.owner = mainOpp;
                    match.state = 'playing';
                    match.duelCooldown = 90;
                }
            };

            if (skill || oppSkill) {
                playTsubasaClashCinematic({
                    subtitle: 'DUEL DE MARQUAGE',
                    title: skill ? skill.name : oppSkill.name,
                    aura: skill ? skill.aura : oppSkill.aura,
                    leftActor: carrier,
                    leftLabel: 'DRIBBLE',
                    leftTarget: driPower,
                    rightActor: mainOpp,
                    rightLabel: 'TACLE',
                    rightTarget: tacPower,
                    verdictText: success ? `${carrier.name} PERCE LA DÉFENSE !` : `${mainOpp.name} RÉCUPÈRE LE BALLON !`
                }, finishDribble);
            } else {
                finishDribble();
            }
        }

        /**
         * ============================================================================
         * 8. VUE 1 (CAMÉRA COULOIR DE TIR) & VUE 2 (DUEL CAGE + 3 DÉNOUEMENTS)
         * ============================================================================
         */
        function resolveShotAction(carrier, engaged, skill) {
            const goalX = carrier.team === 'home' ? AW - 55 : 55;
            const goalY = AH / 2;
            const dist = Math.hypot(goalX - carrier.x, goalY - carrier.y);
            const loss = Math.floor(dist / 85);
            const rolledTir = rollBlitzStat(Math.max(4, carrier.stats.TIR + (skill ? skill.bonusVal : 0) - loss));

            if (skill && skill.effect === 'knockback' && engaged.length > 0) {
                engaged[0].stunTimer = 150;
                addMatchFloatingText(engaged[0].x, engaged[0].y - 20, 'BALAYÉ !', '#F3AF21');
            }

            sfx.special();
            match.ball.owner = null;
            match.ball.reboundArrow = null;
            match.ball.flightData = {
                type: 'shot',
                from: carrier,
                targetX: goalX,
                targetY: goalY + (Math.random() - 0.5) * 32,
                initialPower: rolledTir,
                power: rolledTir,
                skill,
                checked: new Set()
            };
            // Passage immédiat en Vue 1 : Caméra Couloir de Tir zoomée
            match.state = 'shot_corridor';
        }

        function openKeeperReactionDock(shotData, keeper) {
            match.state = 'tactical';
            clearMovementState(true);
            sfx.encounter();

            const dock = document.getElementById('tactical-dock');
            const actionsRow = document.getElementById('duel-step-actions');
            const subRow = document.getElementById('duel-step-sub');

            dock.classList.remove('hidden');
            actionsRow.classList.add('hidden');
            subRow.classList.remove('hidden');

            document.getElementById('duel-tag').textContent = 'ALERTE CAGE !';
            document.getElementById('duel-title').textContent = `${keeper.name} (Gardien)`;
            document.getElementById('duel-opponents-inline').textContent = `Tir de ${shotData.from.name} • Puissance restante ${shotData.power}`;
            document.getElementById('duel-actor-end').textContent = `END ${Math.floor(keeper.end)}/${keeper.maxEnd}`;

            const hasLeviathan = keeper.skills.includes('arret_leviathan') && keeper.end >= 22;
            const shownArr = Math.max(1, keeper.stats.ARR - (keeper.poisonTimer > 0 ? 5 : 0));

            subRow.innerHTML = `
                <div class="grid grid-cols-1 sm:grid-cols-3 gap-2">
                    <button data-sub-dir="up" onclick="executeKeeperChoice('catch', false)" class="btn-abyss p-2.5 rounded-xl bg-sky-950/90 hover:bg-sky-900 border-2 border-[#38BDF8]/70 text-left cursor-pointer">
                        <div class="font-title font-bold text-xs text-[#38BDF8]">⬆️ [1] CAPTER LE BALLON</div>
                        <div class="text-[11px] text-slate-300">ARR <strong>${shownArr}</strong> • Bloque et relance</div>
                    </button>

                    <button data-sub-dir="left down" onclick="executeKeeperChoice('punch', false)" class="btn-abyss p-2.5 rounded-xl bg-amber-950/90 hover:bg-amber-900 border-2 border-[#F3AF21]/70 text-left cursor-pointer">
                        <div class="font-title font-bold text-xs text-[#F3AF21]">⬅️ [2] REPOUSSER DES POINGS</div>
                        <div class="text-[11px] text-emerald-300">ARR +25% (<strong>~${Math.round(shownArr * 1.25)}</strong>) • Renvoie le ballon</div>
                    </button>

                    <button data-sub-dir="right" onclick="executeKeeperChoice('catch', true)" ${!hasLeviathan ? 'disabled' : ''} class="btn-abyss p-2.5 rounded-xl border-2 text-left ${
                        hasLeviathan ? 'bg-indigo-950/90 hover:bg-indigo-900 border-[#F3AF21] cursor-pointer' : 'bg-slate-950/50 border-slate-800 opacity-50 cursor-not-allowed'
                    }">
                        <div class="font-title font-bold text-xs text-[#F3AF21]">➡️ [3] ARRÊT LÉVIATHAN</div>
                        <div class="text-[11px] text-white">ARR +11 • Coût 22 END</div>
                    </button>
                </div>
            `;

            window.executeKeeperChoice = (mode, useSpecial) => {
                dock.classList.add('hidden');
                if (useSpecial) keeper.end = Math.max(0, keeper.end - 22);
                finalizeKeeperDuel(shotData, keeper, mode, useSpecial);
            };
            showFirstGuide('gardien', keeperGuideSteps());
        }

        function finalizeKeeperDuel(shotData, keeper, mode, useSpecial) {
            const poisonMalus = keeper.poisonTimer > 0 ? 5 : 0;
            let rawArr = keeper.stats.ARR + (useSpecial ? 11 : 0) - poisonMalus;
            if (mode === 'punch') rawArr = Math.round(rawArr * 1.25);
            const rolledArr = rollBlitzStat(Math.max(1, rawArr));

            // 3 Dénouements explicites :
            // 1. BUT ! (shotData.power > rolledArr)
            // 2. BALLON REPOUSSÉ ! (mode === 'punch' ou marge serrée <= 3 en faveur du gardien)
            // 3. ARRÊT CAPTÉ ! (le gardien capte fermement à deux mains)
            let outcome = 'catch';
            if (shotData.power > rolledArr) {
                outcome = 'goal';
            } else if (mode === 'punch' || (rolledArr - shotData.power) <= 3) {
                outcome = 'repelled';
            } else {
                outcome = 'catch';
            }

            const verdictMap = {
                goal: `BUUUUT ! ${shotData.from.name} TRANSPERCE LA CAGE !`,
                catch: `ARRÊT CAPTÉ ! ${keeper.name} BLOQUE LE BALLON !`,
                repelled: `BALLON REPOUSSÉ ! PARADE DES POINGS DE ${keeper.name.toUpperCase()} !`
            };

            playTsubasaClashCinematic({
                subtitle: 'VUE 2 • DUEL DEVANT LA CAGE',
                title: shotData.skill ? shotData.skill.name : 'FRAPPE AU BUT',
                aura: shotData.skill ? shotData.skill.aura : 'Choc devant les filets',
                leftActor: shotData.from,
                leftLabel: 'PUISSANCE TIR',
                leftTarget: shotData.power,
                rightActor: keeper,
                rightLabel: mode === 'punch' ? 'POINGS (+25%)' : 'ARRÊT',
                rightTarget: rolledArr,
                verdictText: verdictMap[outcome]
            }, () => {
                clearMovementState(true);
                match.slowMoTimer = 55; // Ralenti de lisibilité

                if (outcome === 'goal') {
                    sfx.goal();
                    const scorerTeam = shotData.from.team;
                    match.goalNetShake = { side: scorerTeam === 'home' ? 'away' : 'home', timer: 55 };
                    keeper.stunTimer = 65; // Gardien projeté dans les filets
                    spawnWaterParticles(match.ball.x, match.ball.y, '#F3AF21', 42);

                    if (scorerTeam === 'home') {
                        match.scoreHome++;
                        shotData.from.matchXP += 45;
                    } else {
                        match.scoreAway++;
                    }

                    showShotOutcomeBanner(
                        'goal',
                        'FILETS TRANSPERCÉS • SCORE MIS À JOUR',
                        `BUT ! - ${shotData.from.name.toUpperCase()}`,
                        `Puissance ${shotData.power} > Arrêt ${rolledArr} • Remise en jeu au centre`
                    );

                    match.ball.flightData = null;
                    matchDelay(1150, () => {
                        if (match.state !== 'ended') {
                            resetPositionsAfterGoal(scorerTeam === 'home' ? 'away' : 'home');
                            match.state = 'playing';
                        }
                    });
                } else if (outcome === 'catch') {
                    sfx.bubble();
                    if (keeper.team === 'home') keeper.matchXP += 28;
                    spawnWaterParticles(keeper.x, keeper.y, '#38BDF8', 26);

                    showShotOutcomeBanner(
                        'catch',
                        'BOUCLIER DU GARDIEN',
                        `ARRÊT CAPTÉ ! - ${keeper.name}`,
                        `Le gardien bloque fermement le tir (${rolledArr} vs ${shotData.power}) et relance`
                    );

                    match.ball.flightData = null;
                    match.ball.owner = keeper;
                    match.ball.strata = keeper.strata;
                    match.state = 'playing';
                    match.duelCooldown = 80;
                } else {
                    // BALLON REPOUSSÉ ! Trajectoire de rebond visible avec flèche directionnelle
                    sfx.rebound();
                    if (keeper.team === 'home') keeper.matchXP += 24;
                    spawnWaterParticles(keeper.x, keeper.y, '#fb923c', 30);

                    const pushDir = keeper.team === 'home' ? 1 : -1;
                    const reboundX = Math.max(160, Math.min(AW - 160, keeper.x + pushDir * (195 + Math.random() * 110)));
                    const reboundY = Math.max(110, Math.min(AH - 110, AH / 2 + (Math.random() - 0.5) * 230));

                    showShotOutcomeBanner(
                        'repelled',
                        'PARADE DES POINGS • BALLON LIBRE',
                        'BALLON REPOUSSÉ DANS L\'AXE !',
                        `${keeper.name} dévie le tir (${rolledArr} vs ${shotData.power}) - Suivez la flèche orange !`
                    );

                    match.ball.owner = null;
                    match.ball.reboundArrow = {
                        fromX: keeper.x,
                        fromY: keeper.y,
                        toX: reboundX,
                        toY: reboundY,
                        timer: 130
                    };
                    match.ball.flightData = {
                        type: 'rebound',
                        from: keeper,
                        targetX: reboundX,
                        targetY: reboundY,
                        power: 0,
                        checked: new Set()
                    };
                    match.state = 'ball_flight';
                }
            });
        }

        function resolveAITacticalTurn(aiCarrier, engaged) {
            const goalX = 55;
            const distToGoal = Math.hypot(goalX - aiCarrier.x, AH / 2 - aiCarrier.y);

            if (distToGoal < 290 && (aiCarrier.role === 'ATT' || aiCarrier.role === 'MIL')) {
                const shootSkill = aiCarrier.skills.map(id => SKILLS_DB[id]).find(s => s && s.cat === 'TIR' && aiCarrier.end >= s.cost);
                if (shootSkill) aiCarrier.end -= shootSkill.cost;
                resolveShotAction(aiCarrier, engaged, shootSkill || null);
                return;
            }

            const forwards = match.players.filter(p => p.team === 'away' && p.uid !== aiCarrier.uid && p.x < aiCarrier.x - 35);
            if (forwards.length > 0 && Math.random() < 0.65) {
                const target = forwards[Math.floor(Math.random() * forwards.length)];
                const passSkill = aiCarrier.skills.map(id => SKILLS_DB[id]).find(s => s && s.cat === 'PAS' && aiCarrier.end >= s.cost);
                if (passSkill) aiCarrier.end -= passSkill.cost;
                sfx.bubble();
                target.strata = aiCarrier.strata;
                match.ball.owner = null;
                match.ball.strata = aiCarrier.strata;
                match.ball.flightData = {
                    type: 'pass',
                    isThrough: false,
                    from: aiCarrier,
                    to: target,
                    targetX: target.x,
                    targetY: target.y,
                    power: rollBlitzStat(aiCarrier.stats.PAS + (passSkill ? passSkill.bonusVal : 0)),
                    skill: passSkill || null,
                    checked: new Set()
                };
                match.state = 'ball_flight';
            } else {
                const driSkill = aiCarrier.skills.map(id => SKILLS_DB[id]).find(s => s && s.cat === 'DRI' && aiCarrier.end >= s.cost);
                if (driSkill) aiCarrier.end -= driSkill.cost;
                resolveDribbleDuel(aiCarrier, engaged, driSkill || null);
            }
        }

        /**
         * ============================================================================
         * 9. BOUCLE PHYSIQUE EN TEMPS RÉEL (DÉPLACEMENTS FLUIDES & RÉCEPTION VERROUILLÉE)
         * ============================================================================
         */
        function updateMatchSimulation() {
            if (!match) return;

            match.level = easierLevel(match.level, Salle.difficulty());
            tickMatchTimers();
            // Counts down only while something moves: an open order leaves it untouched.
            if (match.guideHold > 0 && match.state !== 'tactical' && match.state !== 'dialogue') match.guideHold--;

            if (match.slowMoTimer > 0) match.slowMoTimer--;
            if (match.goalNetShake.timer > 0) match.goalNetShake.timer--;
            if (match.ball.reboundArrow && match.ball.reboundArrow.timer > 0) {
                match.ball.reboundArrow.timer--;
                if (match.ball.reboundArrow.timer <= 0) match.ball.reboundArrow = null;
            }

            // Interpolation douce de la caméra (Zoom 1.35x en Couloir de Tir, 1.0x en jeu normal)
            let targetZoom = 1.0;
            let targetCamX = AW / 2;
            let targetCamY = AH / 2;

            if (match.state === 'shot_corridor' && match.ball.flightData) {
                targetZoom = 1.36;
                targetCamX = (match.ball.x + match.ball.flightData.targetX) * 0.5;
                targetCamY = (match.ball.y + match.ball.flightData.targetY) * 0.5;
            }
            match.camera.zoom += (targetZoom - match.camera.zoom) * 0.12;
            match.camera.x += (targetCamX - match.camera.x) * 0.14;
            match.camera.y += (targetCamY - match.camera.y) * 0.14;
            // The view never leaves the arena, otherwise a strip of the canvas stays unpainted.
            const halfViewW = AW / (2 * match.camera.zoom);
            const halfViewH = AH / (2 * match.camera.zoom);
            match.camera.x = Math.max(halfViewW, Math.min(AW - halfViewW, match.camera.x));
            match.camera.y = Math.max(halfViewH, Math.min(AH - halfViewH, match.camera.y));

            match.bubbles.forEach(b => {
                b.y += b.vy * (0.6 + b.layer * 0.6);
                if (b.y < 15) { b.y = AH - 15; b.x = Math.random() * AW; }
            });
            for (let i = match.particles.length - 1; i >= 0; i--) {
                const pt = match.particles[i];
                pt.x += pt.vx; pt.y += pt.vy; pt.life--;
                if (pt.life <= 0) match.particles.splice(i, 1);
            }
            for (let i = match.floatingLogs.length - 1; i >= 0; i--) {
                const fl = match.floatingLogs[i];
                fl.y -= 0.45; fl.life--;
                if (fl.life <= 0) match.floatingLogs.splice(i, 1);
            }

            if (match.state === 'playing') {
                const timeScale = match.slowMoTimer > 0 ? 0.45 : 1.0;
                match.clock += 0.019 * timeScale;
                if (match.clock >= 90) {
                    if (match.half === 1) {
                        match.half = 2;
                        match.clock = 0;
                        sfx.whistle();
                        match.players.forEach(p => {
                            p.end = Math.min(p.maxEnd, p.end + Math.round(p.maxEnd * 0.35));
                            p.poisonTimer = 0;
                        });
                        addMatchFloatingText(AW / 2, AH / 2, 'MI-TEMPS ! +35% ENDURANCE', '#F3AF21');
                        resetPositionsAfterGoal('away');
                        return;
                    } else {
                        endMatch();
                        return;
                    }
                }

                if (match.duelCooldown > 0) match.duelCooldown--;

                const controlled = getControlledPlayer();
                if (controlled) {
                    document.getElementById('hud-active-player-info').textContent =
                        `Contrôle : ${controlled.name} [${controlled.role}] • Strate ${STRATA_NAMES[controlled.strata]} • END ${Math.floor(controlled.end)}/${controlled.maxEnd}`;
                }

                const mentalityOffset = saveData.mentality === 'attack' ? 80 : (saveData.mentality === 'defend' ? -65 : 0);

                match.players.forEach(p => {
                    if (p.stunTimer > 0) { p.stunTimer--; return; }
                    if (p.poisonTimer > 0) p.poisonTimer--;

                    if (match.ball.owner !== p) {
                        p.end = Math.min(p.maxEnd, p.end + 0.05);
                    }

                    const maxSpeed = (0.92 + p.stats.VIT * 0.06) * timeScale;
                    let mx = 0;
                    let my = 0;

                    if (p === controlled) {
                        if (keys['KeyA'] || keys['KeyQ'] || keys['ArrowLeft'] || touchDirState.left) { mx -= 1; clickTarget = null; }
                        if (keys['KeyD'] || keys['ArrowRight'] || touchDirState.right) { mx += 1; clickTarget = null; }
                        if (keys['KeyW'] || keys['KeyZ'] || keys['ArrowUp'] || touchDirState.up) { my -= 1; clickTarget = null; }
                        if (keys['KeyS'] || keys['ArrowDown'] || touchDirState.down) { my += 1; clickTarget = null; }

                        if (mx === 0 && my === 0 && (gpStickVec.x !== 0 || gpStickVec.y !== 0)) {
                            mx = gpStickVec.x;
                            my = gpStickVec.y;
                            clickTarget = null;
                        }

                        if (mx === 0 && my === 0 && clickTarget) {
                            const dx = clickTarget.x - p.x;
                            const dy = clickTarget.y - p.y;
                            const d = Math.hypot(dx, dy);
                            if (d > 8) { mx = dx / d; my = dy / d; }
                            else clickTarget = null;
                        }
                    } else if (p.role === 'GAR') {
                        const gx = p.team === 'home' ? 88 : AW - 88;
                        const gy = Math.max(AH / 2 - 46, Math.min(AH / 2 + 46, match.ball.y));
                        p.strata = match.ball.strata;
                        const dx = gx - p.x;
                        const dy = gy - p.y;
                        const d = Math.hypot(dx, dy);
                        if (d > 3) { mx = dx / d; my = dy / d; }
                    } else {
                        let tx = p.homeX + (p.team === 'home' ? mentalityOffset : 0);
                        let ty = p.homeY;

                        if (match.ball.owner) {
                            if (match.ball.owner === p) {
                                tx = 145;
                                ty = AH / 2 + Math.sin(match.clock * 0.35) * 95;
                                if (Math.random() < 0.008) p.strata = Math.floor(Math.random() * 3);
                            } else if (match.ball.owner.team === p.team) {
                                const push = p.team === 'home' ? 135 : -135;
                                tx = p.homeX + push;
                                ty = p.homeY + Math.sin(match.clock * 0.3 + p.homeY) * 35;
                            } else {
                                const dBall = Math.hypot(p.x - match.ball.x, p.y - match.ball.y);
                                if (dBall < 230) {
                                    tx = match.ball.x;
                                    ty = match.ball.y;
                                    if (Math.random() < 0.02) p.strata = match.ball.strata;
                                } else {
                                    tx = (p.homeX + match.ball.x) * 0.5;
                                    ty = (p.homeY + match.ball.y) * 0.5;
                                }
                            }
                        } else {
                            // Ballon libre (rebond) : les joueurs proches convergent vers le ballon
                            const dBall = Math.hypot(p.x - match.ball.x, p.y - match.ball.y);
                            if (dBall < 280) {
                                tx = match.ball.x;
                                ty = match.ball.y;
                                p.strata = match.ball.strata;
                            }
                        }

                        const dx = tx - p.x;
                        const dy = ty - p.y;
                        const d = Math.hypot(dx, dy);
                        if (d > 10) { mx = dx / d; my = dy / d; }
                    }

                    const mag = Math.hypot(mx, my);
                    if (mag > 0) {
                        const norm = mag > 1 ? 1 / mag : 1;
                        const targetVx = mx * norm * maxSpeed;
                        const targetVy = my * norm * maxSpeed;
                        p.vx += (targetVx - p.vx) * 0.18;
                        p.vy += (targetVy - p.vy) * 0.18;
                        if (match.ball.owner === p) p.end = Math.max(1, p.end - 0.025);
                    } else {
                        p.vx *= 0.85;
                        p.vy *= 0.85;
                        if (Math.abs(p.vx) < 0.04) p.vx = 0;
                        if (Math.abs(p.vy) < 0.04) p.vy = 0;
                    }

                    p.x += p.vx;
                    p.y += p.vy;

                    // Confinement sphérique
                    const cx = AW / 2;
                    const cy = AH / 2;
                    const rx = AW / 2 - 48;
                    const ry = AH / 2 - 38;
                    const normEll = ((p.x - cx) ** 2) / (rx ** 2) + ((p.y - cy) ** 2) / (ry ** 2);
                    if (normEll > 1) {
                        const a = Math.atan2(p.y - cy, p.x - cx);
                        p.x = cx + Math.cos(a) * rx;
                        p.y = cy + Math.sin(a) * ry;
                    }
                });

                if (match.ball.owner) {
                    const c = match.ball.owner;
                    match.ball.x = c.x + (c.team === 'home' ? 16 : -16);
                    match.ball.y = c.y + 4;
                    match.ball.strata = c.strata;

                    if (match.duelCooldown <= 0) {
                        const engaged = getEngagedOpponents(c);
                        if (engaged.length > 0) openTacticalDock(true, engaged);
                    }
                } else if (!match.ball.flightData) {
                    // Ballon libre au sol après un rebond : le premier joueur au contact le contrôle !
                    for (const p of match.players) {
                        if (p.role === 'GAR' || p.stunTimer > 0) continue;
                        if (Math.hypot(p.x - match.ball.x, p.y - match.ball.y) < 32) {
                            clearMovementState(true);
                            p.strata = match.ball.strata;
                            match.ball.owner = p;
                            match.ball.reboundArrow = null;
                            match.controlledPlayer = p.team === 'home' ? p : match.controlledPlayer;
                            match.duelCooldown = 70;
                            sfx.bubble();
                            addMatchFloatingText(p.x, p.y - 24, `BALLON RÉCUPÉRÉ (${p.name}) !`, p.team === 'home' ? '#38BDF8' : '#fb7185');
                            break;
                        }
                    }
                }
            } else if (match.state === 'ball_flight' || match.state === 'shot_corridor') {
                updateBallFlight();
            }

            updateMatchHUD();
        }

        /**
         * Gestion des trajectoires de passe, tir en couloir et rebond
         */
        function updateBallFlight() {
            const fd = match.ball.flightData;
            if (!fd) return;

            // Synchronisation continue de la strate Z du ballon vers le receveur
            if (fd.type === 'pass' && fd.to) {
                match.ball.strata = fd.to.strata;
                if (fd.isThrough) {
                    const rdx = fd.targetX - fd.to.x;
                    const rdy = fd.targetY - fd.to.y;
                    const rd = Math.hypot(rdx, rdy);
                    if (rd > 6) {
                        const sprintSpeed = (1.5 + fd.to.stats.VIT * 0.08) * (fd.skill && fd.skill.effect === 'boost_receiver' ? 1.25 : 1.0);
                        fd.to.x += (rdx / rd) * Math.min(rd, sprintSpeed);
                        fd.to.y += (rdy / rd) * Math.min(rd, sprintSpeed);
                    }
                }
            }

            const destX = fd.type === 'pass' ? (fd.isThrough ? fd.targetX : fd.to.x) : fd.targetX;
            const destY = fd.type === 'pass' ? (fd.isThrough ? fd.targetY : fd.to.y) : fd.targetY;
            const dx = destX - match.ball.x;
            const dy = destY - match.ball.y;
            const dist = Math.hypot(dx, dy);
            const speed = fd.type === 'shot' ? 6.4 : (fd.type === 'rebound' ? 5.6 : 7.0);

            // Réception verrouillée et fluide (rayon élargi à 38px)
            if (fd.type === 'pass' && fd.to) {
                const distToReceiver = Math.hypot(fd.to.x - match.ball.x, fd.to.y - match.ball.y);
                if (distToReceiver <= 38 || dist <= speed + 6) {
                    sfx.bubble();
                    clearMovementState(true);
                    fd.to.x = match.ball.x;
                    fd.to.y = match.ball.y;
                    fd.to.receivingTarget = null;
                    match.ball.owner = fd.to;
                    match.ball.strata = fd.to.strata;
                    match.ball.flightData = null;
                    if (fd.from.team === 'home') {
                        fd.from.matchXP += (fd.isThrough ? 20 : 14);
                        match.controlledPlayer = fd.to;
                    }
                    addMatchFloatingText(fd.to.x, fd.to.y - 26, fd.isThrough ? 'APPEL CONTRÔLÉ !' : 'PASSE CAPTÉE !', '#34d399');
                    match.state = 'playing';
                    match.duelCooldown = 85; // Temps de grâce anti-boucle à la réception
                    return;
                }
            } else if (fd.type === 'rebound' && dist <= speed + 6) {
                // Le ballon repoussé retombe sur le terrain et devient un ballon libre disputé !
                match.ball.x = fd.targetX;
                match.ball.y = fd.targetY;
                match.ball.flightData = null;
                match.state = 'playing';
                match.duelCooldown = 45;
                return;
            } else if (fd.type === 'shot' && dist <= speed + 6) {
                // Arrivée devant la cage -> bascule sur Vue 2 (Duel Gardien)
                const keeper = match.players.find(p => p.team !== fd.from.team && p.role === 'GAR');
                if (keeper && fd.skill && fd.skill.effect === 'poison') {
                    keeper.poisonTimer = 650;
                    addMatchFloatingText(keeper.x, keeper.y - 40, 'VENIN ! ARR -5', '#c084fc');
                }
                if (keeper && keeper.team === 'home') {
                    openKeeperReactionDock(fd, keeper);
                } else if (keeper) {
                    const useSpec = keeper.skills.includes('arret_leviathan') && keeper.end >= 22 && Math.random() < 0.55;
                    if (useSpec) keeper.end -= 22;
                    finalizeKeeperDuel(fd, keeper, Math.random() < 0.35 ? 'punch' : 'catch', useSpec);
                }
                return;
            }

            match.ball.x += (dx / dist) * speed;
            match.ball.y += (dy / dist) * speed;
            spawnWaterParticles(match.ball.x, match.ball.y, fd.type === 'shot' ? '#F3AF21' : '#38BDF8', 2);

            if (fd.type === 'rebound') return;

            // Interceptions adverses sur la trajectoire
            const defenders = match.players.filter(p =>
                p.team !== fd.from.team &&
                p.role !== 'GAR' &&
                p.stunTimer <= 0 &&
                Math.abs(p.strata - match.ball.strata) <= 1 &&
                Math.hypot(p.x - match.ball.x, p.y - match.ball.y) < 35
            );

            for (const def of defenders) {
                if (fd.checked.has(def.uid)) continue;
                fd.checked.add(def.uid);

                let defSkill = null;
                if (def.team === 'away' && def.skills.includes('muraille_atlantide') && def.end >= 18 && Math.random() < 0.45) {
                    defSkill = SKILLS_DB.muraille_atlantide;
                    def.end -= defSkill.cost;
                }
                const intVal = rollBlitzStat(def.stats.INT + (defSkill ? defSkill.bonusVal : 0));

                if (fd.skill && fd.skill.effect === 'drain') def.end = Math.max(0, def.end - 18);

                if (intVal >= fd.power) {
                    sfx.impact();
                    clearMovementState(true);
                    spawnWaterParticles(def.x, def.y, '#F3AF21', 18);
                    addMatchFloatingText(def.x, def.y - 24, `INTERCEPTÉ ! (${intVal} vs ${fd.power})`, '#F3AF21');
                    if (def.team === 'home') def.matchXP += 22;
                    if (fd.to) fd.to.receivingTarget = null;
                    match.ball.owner = def;
                    match.ball.strata = def.strata;
                    match.ball.flightData = null;
                    match.state = 'playing';
                    match.duelCooldown = 85;
                    return;
                } else {
                    fd.power = Math.max(1, fd.power - Math.floor(intVal * 0.55));
                    addMatchFloatingText(def.x, def.y - 20, `DÉVIÉ ! (Reste ${fd.power})`, '#94a3b8');
                }
            }
        }

        function updateMatchHUD() {
            document.getElementById('hud-score-home').textContent = match.scoreHome;
            document.getElementById('hud-score-away').textContent = match.scoreAway;
            document.getElementById('hud-half').textContent = match.half === 1 ? '1ère MI-TEMPS' : '2ème MI-TEMPS';
            const totalSec = Math.floor((match.half - 1) * 90 + match.clock);
            document.getElementById('hud-timer').textContent =
                `${String(Math.floor(totalSec / 60)).padStart(2, '0')}:${String(totalSec % 60).padStart(2, '0')}`;
        }

        function endMatch() {
            match.state = 'ended';
            sfx.whistle();

            const won = match.scoreHome > match.scoreAway;
            const draw = match.scoreHome === match.scoreAway;
            const chapBonusXP = match.chapIdx * 18;
            const baseXP = (won ? 65 : (draw ? 38 : 22)) + chapBonusXP;

            const xpHtml = [];
            match.players.filter(p => p.team === 'home').forEach(mp => {
                const rp = saveData.roster[mp.rosterIdx];
                const earned = mp.matchXP + baseXP;
                const up = grantPlayerXP(rp, earned);
                xpHtml.push(`
                    <div class="flex items-center justify-between py-1 border-b border-slate-800/80">
                        <span class="font-bold text-white">${rp.name} <span class="text-slate-400">(Niv.${rp.level})</span></span>
                        <span class="font-tech text-[#38BDF8]">+${earned} XP ${up ? '<strong class="text-[#F3AF21] ml-1">★ NIVEAU +1 !</strong>' : ''}</span>
                    </div>
                `);
            });

            const beaten = recordMatchResult(won, draw);

            let rewardNotes = [];
            if (won) {
                saveData.totalWins++;
                if (match.modeType === 'adventure') {
                    const chap = match.chap;
                    // The chapter loot is paid once; a replay pays like a friendly match.
                    const firstClear = match.chapIdx >= saveData.adventureChapter;
                    const loot = firstClear ? chap.rewardDenarii : friendlyPrize(match.chapIdx);
                    saveData.denarii += loot;
                    rewardNotes.push(firstClear ? `+${loot} Deniers gagnés !` : `Chapitre rejoué : +${loot} Deniers.`);
                    if (chap.rewardSkill && !saveData.unlockedSkills.includes(chap.rewardSkill)) {
                        saveData.unlockedSkills.push(chap.rewardSkill);
                        rewardNotes.push(`Technique apprise : ${SKILLS_DB[chap.rewardSkill].name} !`);
                    }
                    if (chap.rewardAcc && !saveData.inventoryAccessories.includes(chap.rewardAcc)) {
                        saveData.inventoryAccessories.push(chap.rewardAcc);
                        rewardNotes.push(`Relique obtenue : ${ACCESSORIES_DB[chap.rewardAcc].name} !`);
                    }
                    if (firstClear && match.chapIdx === CAMPAIGN_CHAPTERS.length - 1) match.finale = 'campagne';
                    if (match.chapIdx === saveData.adventureChapter && saveData.adventureChapter < 6) {
                        saveData.adventureChapter++;
                    }
                } else if (match.modeType === 'tournament') {
                    const prizes = [180, 320, 550];
                    const prize = prizes[saveData.tournamentRound] || 180;
                    saveData.denarii += prize;
                    rewardNotes.push(`Prime de Coupe : +${prize} Deniers !`);
                    // A cup counts at the easiest difficulty of its three wins (unknown for a run started before 1.2.0).
                    saveData.cupLevel = saveData.tournamentRound === 0
                        ? match.level
                        : easierLevel(saveData.cupLevel || 'normal', match.level);
                    if (saveData.tournamentRound < 2) saveData.tournamentRound++;
                    else {
                        saveData.cupsWon++;
                        Salle.add('cups');
                        match.finale = 'coupe';
                        if (saveData.cupLevel === 'difficile') Salle.add('cups_difficile');
                        saveData.tournamentRound = 0;
                        rewardNotes.push('CHAMPIONS DE LA COUPE DES ABYSSES !');
                    }
                } else {
                    const prize = friendlyPrize(match.chapIdx);
                    saveData.denarii += prize;
                    rewardNotes.push(`+${prize} Deniers d'entraînement (conservés pour toute l'aventure) !`);
                }
            } else {
                saveData.denarii += 35;
                rewardNotes.push('+35 Deniers de participation.');
                if (match.modeType === 'tournament') {
                    if (draw) {
                        rewardNotes.push('Match nul : ce tour de Coupe est à rejouer.');
                    } else {
                        saveData.tournamentRound = 0;
                        rewardNotes.push('Éliminés : la Coupe repart au Tour 1.');
                    }
                }
            }

            persistSave();

            const showFinalModal = () => {
                document.getElementById('end-badge').textContent = won ? 'VICTOIRE !' : (draw ? 'MATCH NUL' : 'DÉFAITE');
                document.getElementById('end-title').textContent = won
                    ? `TRIOMPHE : ${saveData.clubName.toUpperCase()}`
                    : (draw ? 'ÉGALITÉ DANS L\'ARÈNE' : `${match.chap.enemyName.toUpperCase()} L'EMPORTE`);
                document.getElementById('end-score-line').textContent = `${match.scoreHome} - ${match.scoreAway}`;
                document.getElementById('end-xp-summary').innerHTML = `
                    ${beaten.length ? `<div class="end-record"><strong>Nouveau record !</strong> ${beaten.join(' • ')}</div>` : ''}
                    <div class="p-2 mb-2 rounded bg-amber-500/20 border border-[#F3AF21] text-[#F3AF21] font-bold text-center">
                        ${rewardNotes.join(' • ')}
                    </div>
                    ${xpHtml.join('')}
                `;
                document.getElementById('match-end-modal').classList.remove('hidden');
            };

            if (won && match.modeType === 'adventure' && match.chap.postWinDialogues) {
                playStoryDialogues(match.chap.postWinDialogues, `${match.chap.roman} : Victoire`, 'Après-Match', showFinalModal);
            } else {
                showFinalModal();
            }
        }

        document.getElementById('end-btn-continue').onclick = () => {
            // The last chapter or a cup won closes the story.
            const finale = match && match.finale;
            abandonMatch();
            switchView('menu');
            if (finale) Salle.guide(RECIT_FIN[finale]);
        };

        const RECIT_FIN = {
            campagne: [
                { title: 'Le trône est vide', text: 'Les rois engloutis rendent les armes et la mer se calme d\'un coup. À Ostia, tout le port est sur les quais.' },
                { title: 'Duc in altum', text: '« Avance au large » (Luc, 5).\nL\'abbé Benoît bénit les filets, les barques et, pour finir, le ballon. La Légion d\'Ostia replonge demain.', ok: 'Au large' }
            ],
            coupe: [
                { title: 'La Coupe des Abysses', text: 'Trois tours, trois victoires. La coupe remonte à la surface, ruisselante, au bout des bras de la légion.' },
                { title: 'Duc in altum', text: '« Avance au large » (Luc, 5).\nL\'abbé Benoît propose d\'y servir la soupe du port. Adopté à l\'unanimité.', ok: 'À table' }
            ]
        };

        /**
         * ============================================================================
         * 10. RENDU 2.5D EN PERSPECTIVE + CAMÉRA COULOIR DE TIR & FLÈCHE DE REBOND
         * ============================================================================
         */
        function drawArrowHelper(x1, y1, x2, y2, color, width = 3.5) {
            const ang = Math.atan2(y2 - y1, x2 - x1);
            const headLen = 14;
            ctx.save();
            ctx.strokeStyle = color;
            ctx.fillStyle = color;
            ctx.lineWidth = width;
            ctx.setLineDash([8, 6]);
            ctx.beginPath();
            ctx.moveTo(x1, y1);
            ctx.lineTo(x2, y2);
            ctx.stroke();
            ctx.setLineDash([]);

            ctx.beginPath();
            ctx.moveTo(x2, y2);
            ctx.lineTo(x2 - headLen * Math.cos(ang - Math.PI / 6), y2 - headLen * Math.sin(ang - Math.PI / 6));
            ctx.lineTo(x2 - headLen * Math.cos(ang + Math.PI / 6), y2 - headLen * Math.sin(ang + Math.PI / 6));
            ctx.closePath();
            ctx.fill();
            ctx.restore();
        }

        function drawArena25D() {
            if (!match) return;

            ctx.clearRect(0, 0, AW, AH);
            ctx.save();
            // Application du zoom et travelling caméra dynamique (Vue 1 : Couloir de Tir)
            if (match.camera.zoom > 1.005) {
                ctx.translate(AW / 2, AH / 2);
                ctx.scale(match.camera.zoom, match.camera.zoom);
                ctx.translate(-match.camera.x, -match.camera.y);
            }

            const bgGrad = ctx.createRadialGradient(AW / 2, AH * 0.35, 30, AW / 2, AH / 2, AW * 0.7);
            bgGrad.addColorStop(0, '#0F2A6B');
            bgGrad.addColorStop(0.58, '#081b42');
            bgGrad.addColorStop(1, '#071326');
            ctx.fillStyle = bgGrad;
            ctx.fillRect(0, 0, AW, AH);

            const cx = AW / 2;
            const cy = AH / 2 + 12;
            const rx = AW / 2 - 34;
            const ry = AH / 2 - 34;

            ctx.save();
            ctx.beginPath();
            ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
            ctx.clip();

            for (let i = -3; i <= 3; i++) {
                const beamX = cx + i * 115 + Math.sin(match.clock * 0.25 + i) * 20;
                const beamGrad = ctx.createLinearGradient(beamX, 20, beamX + 40, AH);
                beamGrad.addColorStop(0, 'rgba(56, 189, 248, 0.14)');
                beamGrad.addColorStop(1, 'rgba(56, 189, 248, 0.0)');
                ctx.fillStyle = beamGrad;
                ctx.beginPath();
                ctx.moveTo(beamX - 35, 20);
                ctx.lineTo(beamX + 35, 20);
                ctx.lineTo(beamX + 95, AH);
                ctx.lineTo(beamX - 15, AH);
                ctx.closePath();
                ctx.fill();
            }

            ctx.strokeStyle = 'rgba(56, 189, 248, 0.15)';
            ctx.lineWidth = 1.5;
            for (let lat = -0.65; lat <= 0.65; lat += 0.325) {
                const py = cy + lat * ry;
                const rowRx = rx * Math.cos(lat * 1.15);
                ctx.beginPath();
                ctx.ellipse(cx, py, rowRx, ry * 0.14, 0, 0, Math.PI * 2);
                ctx.stroke();
            }
            for (let lon = -0.75; lon <= 0.75; lon += 0.25) {
                ctx.beginPath();
                ctx.ellipse(cx, cy, Math.abs(lon) * rx, ry, 0, 0, Math.PI * 2);
                ctx.stroke();
            }

            ctx.strokeStyle = 'rgba(56, 189, 248, 0.42)';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.moveTo(cx, cy - ry);
            ctx.lineTo(cx, cy + ry);
            ctx.stroke();

            ctx.beginPath();
            ctx.ellipse(cx, cy, 85, 62, 0, 0, Math.PI * 2);
            ctx.stroke();

            match.bubbles.forEach(b => {
                ctx.fillStyle = `rgba(186, 230, 253, ${0.18 + b.layer * 0.32})`;
                ctx.beginPath();
                ctx.arc(b.x, b.y, b.r * (0.7 + b.layer * 0.6), 0, Math.PI * 2);
                ctx.fill();
            });

            ctx.restore();

            ctx.strokeStyle = '#38BDF8';
            ctx.lineWidth = 4;
            ctx.beginPath();
            ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
            ctx.stroke();

            // Cages avec animation de vibration / filet déformé en cas de BUT !
            const shakeHome = match.goalNetShake.side === 'home' && match.goalNetShake.timer > 0
                ? Math.sin(match.goalNetShake.timer * 1.8) * 9 : 0;
            const shakeAway = match.goalNetShake.side === 'away' && match.goalNetShake.timer > 0
                ? Math.sin(match.goalNetShake.timer * 1.8) * 9 : 0;

            ctx.fillStyle = 'rgba(56, 189, 248, 0.32)';
            ctx.strokeStyle = '#38BDF8';
            ctx.lineWidth = 3;
            ctx.fillRect(28 + shakeHome, cy - 56, 26, 112);
            ctx.strokeRect(28 + shakeHome, cy - 56, 26, 112);

            ctx.fillStyle = 'rgba(244, 63, 94, 0.32)';
            ctx.strokeStyle = '#f43f5e';
            ctx.fillRect(AW - 54 + shakeAway, cy - 56, 26, 112);
            ctx.strokeRect(AW - 54 + shakeAway, cy - 56, 26, 112);

            // Couloir de Tir (Vue 1) : ligne lumineuse + jauge flottante de puissance restante
            if (match.state === 'shot_corridor' && match.ball.flightData) {
                const fd = match.ball.flightData;
                drawArrowHelper(match.ball.x, match.ball.y, fd.targetX, fd.targetY, '#F3AF21', 4);
                ctx.font = 'bold 12px Orbitron, sans-serif';
                ctx.textAlign = 'center';
                ctx.fillStyle = '#F3AF21';
                ctx.fillText(`⚡ PUISSANCE TIR : ${fd.power}`, match.ball.x, match.ball.y - 24);
            }

            // Flèche lumineuse indiquant la trajectoire du ballon repoussé !
            if (match.ball.reboundArrow) {
                const ra = match.ball.reboundArrow;
                drawArrowHelper(ra.fromX, ra.fromY, ra.toX, ra.toY, '#fb923c', 4);
                ctx.strokeStyle = '#fb923c';
                ctx.lineWidth = 2.5;
                ctx.beginPath();
                ctx.arc(ra.toX, ra.toY, 16 + Math.sin(ra.timer * 0.25) * 4, 0, Math.PI * 2);
                ctx.stroke();
                ctx.font = 'bold 10px Orbitron, sans-serif';
                ctx.textAlign = 'center';
                ctx.fillStyle = '#fb923c';
                ctx.fillText('ZONE DE REBOND', ra.toX, ra.toY - 22);
            }

            // Marqueur de passe en profondeur en cours
            if (match.state === 'ball_flight' && match.ball.flightData && match.ball.flightData.isThrough) {
                const fd = match.ball.flightData;
                ctx.strokeStyle = '#F3AF21';
                ctx.lineWidth = 2.5;
                ctx.setLineDash([5, 4]);
                ctx.beginPath();
                ctx.ellipse(fd.targetX, fd.targetY, 22, 11, 0, 0, Math.PI * 2);
                ctx.stroke();
                ctx.setLineDash([]);
            }

            // Viseur tactique de passe sur carte
            const carrier = match.ball.owner;
            if (carrier && carrier.team === 'home' && (match.state === 'pass_aim' || match.state === 'playing')) {
                const plan = evaluatePassTargetOnMap(mouseArenaPos.x, mouseArenaPos.y, carrier, match.pendingPassSkill);
                const cLift = (1 - carrier.strata) * 18;

                ctx.save();
                ctx.strokeStyle = plan.isThrough ? 'rgba(243, 175, 33, 0.72)' : 'rgba(52, 211, 153, 0.78)';
                ctx.lineWidth = 2.5;
                ctx.setLineDash([6, 5]);
                ctx.beginPath();
                ctx.moveTo(carrier.x, carrier.y - cLift);
                ctx.lineTo(plan.targetX, plan.targetY);
                ctx.stroke();
                ctx.setLineDash([]);

                ctx.strokeStyle = plan.isThrough ? '#F3AF21' : '#34d399';
                ctx.lineWidth = 2.5;
                ctx.beginPath();
                ctx.arc(plan.targetX, plan.targetY, plan.isThrough ? 16 : 24, 0, Math.PI * 2);
                ctx.stroke();

                ctx.font = 'bold 10px Orbitron, sans-serif';
                ctx.textAlign = 'center';
                ctx.fillStyle = plan.isThrough ? '#F3AF21' : '#34d399';
                const labelTxt = plan.isThrough
                    ? `PROFONDEUR → ${plan.receiver ? plan.receiver.name : ''} (PAS ~${plan.netPas})`
                    : `PASSE → ${plan.receiver.name} [${STRATA_SHORT[plan.receiver.strata]}] (PAS ~${plan.netPas})`;
                ctx.fillText(labelTxt, plan.targetX, plan.targetY - 22);
                ctx.restore();
            }

            // Cible de nage (clic droit)
            if (clickTarget && match.state === 'playing') {
                ctx.strokeStyle = '#38BDF8';
                ctx.lineWidth = 2;
                ctx.beginPath();
                ctx.arc(clickTarget.x, clickTarget.y, 11 + Math.sin(match.clock * 4) * 3, 0, Math.PI * 2);
                ctx.stroke();
            }

            // Rendu 2.5D des 12 joueurs
            const sortedPlayers = [...match.players].sort((a, b) => (a.y + a.strata * 10) - (b.y + b.strata * 10));
            const controlled = getControlledPlayer();

            sortedPlayers.forEach(p => {
                const isHome = p.team === 'home';
                const isCarrier = match.ball.owner === p;
                const isCtrl = p === controlled;

                const zLift = (1 - p.strata) * 18;
                const scale25D = p.strata === 0 ? 1.12 : (p.strata === 1 ? 1.0 : 0.88);
                const groundY = p.y + 22;
                const drawY = p.y - zLift;

                ctx.fillStyle = 'rgba(7, 19, 38, 0.6)';
                ctx.beginPath();
                ctx.ellipse(p.x, groundY, 16 * scale25D, 7 * scale25D, 0, 0, Math.PI * 2);
                ctx.fill();

                ctx.strokeStyle = isHome ? 'rgba(56, 189, 248, 0.45)' : 'rgba(244, 63, 94, 0.45)';
                ctx.lineWidth = 1.5;
                ctx.setLineDash([3, 3]);
                ctx.beginPath();
                ctx.moveTo(p.x, groundY);
                ctx.lineTo(p.x, drawY + 12);
                ctx.stroke();
                ctx.setLineDash([]);

                if (isCarrier || isCtrl) {
                    ctx.strokeStyle = isCarrier ? '#F3AF21' : '#38BDF8';
                    ctx.lineWidth = isCarrier ? 3.5 : 2;
                    ctx.beginPath();
                    ctx.ellipse(p.x, drawY + 10, 24 * scale25D, 11 * scale25D, 0, 0, Math.PI * 2);
                    ctx.stroke();
                }

                // Bouclier lumineux autour du gardien lorsqu'il vient de capter le ballon
                if (p.role === 'GAR' && isCarrier) {
                    ctx.strokeStyle = '#38BDF8';
                    ctx.lineWidth = 3;
                    ctx.beginPath();
                    ctx.arc(p.x, drawY, 27 * scale25D, 0, Math.PI * 2);
                    ctx.stroke();
                }

                if (Math.hypot(p.vx, p.vy) > 0.25) {
                    const ang = Math.atan2(p.vy, p.vx);
                    ctx.fillStyle = isHome ? '#38BDF8' : '#fb7185';
                    ctx.beginPath();
                    ctx.moveTo(p.x + Math.cos(ang) * 26, drawY + Math.sin(ang) * 26);
                    ctx.lineTo(p.x + Math.cos(ang + 2.5) * 18, drawY + Math.sin(ang + 2.5) * 18);
                    ctx.lineTo(p.x + Math.cos(ang - 2.5) * 18, drawY + Math.sin(ang - 2.5) * 18);
                    ctx.closePath();
                    ctx.fill();
                }

                const rad = 18 * scale25D;
                ctx.fillStyle = isHome ? saveData.primaryColor : match.chap.enemyColor;
                ctx.beginPath();
                ctx.arc(p.x, drawY, rad, 0, Math.PI * 2);
                ctx.fill();
                ctx.strokeStyle = isCarrier ? '#F3AF21' : '#ffffff';
                ctx.lineWidth = isCarrier ? 3 : 2;
                ctx.stroke();

                ctx.fillStyle = p.hairColor;
                ctx.beginPath();
                ctx.arc(p.x, drawY - 5 * scale25D, 10 * scale25D, Math.PI, 0);
                ctx.fill();

                ctx.font = `bold ${Math.round(11 * scale25D)}px Cinzel, serif`;
                ctx.textAlign = 'center';
                ctx.fillStyle = '#ffffff';
                ctx.fillText(p.num || 'X', p.x, drawY + 6 * scale25D);

                if (p.stunTimer > 0) {
                    ctx.font = '14px Inter';
                    ctx.fillText('💫', p.x, drawY - 26);
                } else if (p.poisonTimer > 0) {
                    ctx.font = '14px Inter';
                    ctx.fillText('☠️', p.x, drawY - 26);
                }

                const labelY = drawY - rad - 10;
                ctx.font = 'bold 11px Inter, sans-serif';
                ctx.fillStyle = '#ffffff';
                ctx.fillText(`${p.name} N.${p.level} [${STRATA_SHORT[p.strata]}]`, p.x, labelY);

                const barW = 36;
                const endRatio = Math.max(0, p.end / p.maxEnd);
                ctx.fillStyle = 'rgba(7, 19, 38, 0.9)';
                ctx.fillRect(p.x - barW / 2, drawY + rad + 4, barW, 5);
                ctx.fillStyle = endRatio > 0.35 ? '#38BDF8' : '#f43f5e';
                ctx.fillRect(p.x - barW / 2, drawY + rad + 4, barW * endRatio, 5);
            });

            // Ballon 2.5D
            const ballZLift = (1 - match.ball.strata) * 18;
            const ballDrawY = match.ball.y - ballZLift;
            ctx.fillStyle = 'rgba(7, 19, 38, 0.55)';
            ctx.beginPath();
            ctx.ellipse(match.ball.x, match.ball.y + 20, 9, 4, 0, 0, Math.PI * 2);
            ctx.fill();

            ctx.fillStyle = '#F3AF21';
            ctx.beginPath();
            ctx.arc(match.ball.x, ballDrawY, 9, 0, Math.PI * 2);
            ctx.fill();
            ctx.strokeStyle = '#ffffff';
            ctx.lineWidth = 2.5;
            ctx.stroke();

            match.particles.forEach(pt => {
                ctx.fillStyle = pt.color;
                ctx.beginPath();
                ctx.arc(pt.x, pt.y, pt.r, 0, Math.PI * 2);
                ctx.fill();
            });
            match.floatingLogs.forEach(fl => {
                ctx.font = 'bold 12px Orbitron, sans-serif';
                ctx.textAlign = 'center';
                ctx.fillStyle = fl.color;
                ctx.fillText(fl.text, fl.x, fl.y);
            });

            ctx.restore(); // Fin de la transformation caméra

            drawMiniRadar();
        }

        function drawMiniRadar() {
            const rCx = AW - 68;
            const rCy = 62;
            const rRx = 52;
            const rRy = 34;

            ctx.fillStyle = 'rgba(7, 19, 38, 0.85)';
            ctx.beginPath();
            ctx.ellipse(rCx, rCy, rRx, rRy, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.strokeStyle = 'rgba(56, 189, 248, 0.55)';
            ctx.lineWidth = 1.5;
            ctx.stroke();

            match.players.forEach(p => {
                const px = rCx + ((p.x - AW / 2) / (AW / 2)) * (rRx - 6);
                const py = rCy + ((p.y - AH / 2) / (AH / 2)) * (rRy - 5);
                ctx.fillStyle = p.team === 'home' ? '#38BDF8' : '#f43f5e';
                ctx.beginPath();
                ctx.arc(px, py, 3, 0, Math.PI * 2);
                ctx.fill();
            });

            const bx = rCx + ((match.ball.x - AW / 2) / (AW / 2)) * (rRx - 6);
            const by = rCy + ((match.ball.y - AH / 2) / (AH / 2)) * (rRy - 5);
            ctx.fillStyle = '#F3AF21';
            ctx.beginPath();
            ctx.arc(bx, by, 3.5, 0, Math.PI * 2);
            ctx.fill();
        }

        let loopLast = null;
        let loopLag = 0;

        function matchLoop(now) {
            if (!match) return;
            if (Salle.isOpen()) {
                // Pause menu or confirmation: nothing moves, nothing stays held.
                loopLast = null;
                loopLag = 0;
                clearMovementState(false);
                document.body.classList.add('game-frozen');
            } else {
                document.body.classList.remove('game-frozen');
                // Same speed on any screen refresh rate; a long hitch is not replayed.
                loopLag += loopLast === null ? STEP_MS : Math.min(100, now - loopLast);
                loopLast = now;
                while (loopLag >= STEP_MS - 1 && !Salle.isOpen()) {
                    updateMatchSimulation();
                    loopLag -= STEP_MS;
                }
            }
            drawArena25D();
            matchAnimId = requestAnimationFrame(matchLoop);
        }

        /**
         * ============================================================================
         * 11. LIAISON DES ÉVÉNEMENTS DE NAVIGATION ET DÉMARRAGE
         * ============================================================================
         */
        document.getElementById('menu-btn-adventure').onclick = openAdventureView;
        document.getElementById('menu-btn-tournament').onclick = openTournamentView;
        document.getElementById('menu-btn-friendly').onclick = openFriendlyView;
        document.getElementById('menu-btn-locker').onclick = openLockerView;

        document.getElementById('setup-btn-back').onclick = () => { sfx.bubble(); switchView('menu'); };
        document.getElementById('locker-btn-back').onclick = () => { sfx.bubble(); switchView('menu'); };
        function goToTitle() {
            stopIntroAutoplay();
            abandonMatch();
            switchView('menu');
        }

        document.getElementById('btn-home').onclick = async () => {
            if (!(await confirmAbandon())) return;
            sfx.bubble();
            goToTitle();
        };

        function updateAudioButton() {
            const silent = sfx.muted || sfx.level <= 0;
            document.getElementById('audio-icon').textContent = silent ? '🔇' : '🔊';
            document.getElementById('audio-label').textContent = sfx.muted ? 'Audio : OFF' : (silent ? 'Audio : 0 %' : 'Audio : ON');
        }
        document.getElementById('btn-audio').onclick = () => {
            sfx.toggle();
            updateAudioButton();
        };

        document.getElementById('btn-reset-save').onclick = async () => {
            const yes = await Salle.confirm("Réinitialiser la sauvegarde ?\nAventure, Coupe, Deniers, recrues, niveaux et équipements seront effacés.",
                { ok: 'Effacer tout' });
            if (!yes) return;
            saveData = createInitialSave();
            persistSave();
            sfx.impact();
            openIntroShowcase();
        };
        document.getElementById('menu-btn-portal').onclick = () => Salle.goPortal();

        /**
         * On-screen help: a few bubbles over the real screen (drawn by js/socle.js, which pauses the game).
         */
        let inputKind = window.matchMedia('(pointer: coarse)').matches ? 'touch' : 'keys';
        window.addEventListener('pointerdown', (e) => { inputKind = e.pointerType === 'touch' ? 'touch' : 'keys'; }, true);
        window.addEventListener('keydown', () => { inputKind = 'keys'; });

        // Wording for the device in use.
        const byInput = (keys, pad, touch) => (inputKind === 'pad' ? pad : (inputKind === 'touch' ? touch : keys));

        // Viewport rectangle of something drawn on the arena (centre and size in arena units, camera included).
        function arenaBox(x, y, w, h) {
            const r = canvas.getBoundingClientRect();
            const k = r.width / AW;
            const cam = match.camera;
            const zoom = cam.zoom > 1.005 ? cam.zoom : 1;
            if (zoom > 1) {
                x = (x - cam.x) * zoom + AW / 2;
                y = (y - cam.y) * zoom + AH / 2;
            }
            return { x: r.left + (x - w * zoom / 2) * k, y: r.top + (y - h * zoom / 2) * k, w: w * zoom * k, h: h * zoom * k };
        }

        // A swimmer with his name and endurance bar.
        const swimmerBox = (p) => (p ? arenaBox(p.x, p.y - (1 - p.strata) * 18 - 4, 90, 78) : null);

        function matchGuideSteps() {
            const mine = () => getControlledPlayer();
            const forward = () => match.players
                .filter(p => p.team === 'home' && p.role !== 'GAR' && p !== getControlledPlayer())
                .sort((a, b) => b.x - a.x)[0];
            return [
                {
                    title: 'Marquez dans la cage rouge',
                    text: 'Elle est à droite, la vôtre à gauche. Après deux mi-temps, le plus de buts l\'emporte.',
                    at: () => arenaBox(AW - 41, AH / 2 + 12, 40, 124)
                },
                {
                    title: 'Votre nageur',
                    text: 'Vous dirigez le joueur cerclé. ' + byInput(
                        'Nagez avec Z Q S D ou les flèches.',
                        'Nagez avec le stick ou la croix.',
                        'Nagez avec les flèches à l\'écran.'),
                    at: () => swimmerBox(mine())
                },
                {
                    title: 'La passe',
                    text: byInput(
                        'Cliquez sur un coéquipier pour lui donner le ballon. Cliquez dans l\'eau libre pour lancer un appel.',
                        'Appuyez sur A, visez au stick, puis A. Visez un coéquipier, ou l\'eau libre pour lancer un appel.',
                        'Touchez un coéquipier pour lui donner le ballon. Touchez l\'eau libre pour lancer un appel.'),
                    at: () => swimmerBox(forward())
                },
                {
                    title: 'Le tir',
                    text: byInput(
                        'Avec le ballon, Espace ouvre vos ordres. Approchez-vous de la cage, puis choisissez Tirer.',
                        'Avec le ballon, Y ouvre vos ordres. Approchez-vous de la cage, puis choisissez Tirer.',
                        'Avec le ballon, DUEL ouvre vos ordres. Approchez-vous de la cage, puis choisissez Tirer.'),
                    at: () => document.getElementById(inputKind === 'touch' ? 'mobile-btn-tactics' : 'btn-tactical-pause')
                }
            ];
        }

        // The whole dock, or one line of its heading when it fills a short screen (the bubble would hide it).
        function dockTarget(lineId) {
            const dock = document.getElementById('tactical-dock');
            const box = dock.getBoundingClientRect();
            // A bubble needs about 200 px above or below its target.
            return box.top < 200 && window.innerHeight - box.bottom < 200
                ? document.getElementById(lineId) : dock;
        }

        function duelGuideSteps() {
            return [
                {
                    title: 'Le jeu est figé',
                    text: 'Au contact d\'un adversaire, tout s\'arrête : prenez votre temps. ' + byInput(
                        'Choisissez avec les flèches, 1 à 4 ou la souris.',
                        'Choisissez avec la croix ou le stick.',
                        'Touchez votre choix.'),
                    at: () => dockTarget('duel-tag')
                },
                {
                    title: 'Tirer ou dribbler',
                    text: 'Le tir faiblit avec la distance : frappez de près. Dribbler oppose votre DRI au TAC du marqueur.',
                    at: '#act-shoot'
                },
                {
                    title: 'Les techniques',
                    text: 'Bien plus fortes, elles coûtent de l\'endurance (END). Gardez-en pour les tirs décisifs.',
                    at: '#act-skills'
                },
                {
                    title: 'La profondeur',
                    text: 'Un adversaire en Surface ne peut rien contre vous en Profond, et inversement. ' + byInput(
                        'En nageant, changez avec R et E.',
                        'En nageant, changez avec LB et RB.',
                        'En nageant, utilisez les boutons SURFACE et PROFOND.'),
                    at: '#duel-actor-end'
                }
            ];
        }

        function keeperGuideSteps() {
            const choice = (dir) => `#duel-step-sub button[data-sub-dir="${dir}"]`;
            return [
                {
                    title: 'Alerte cage !',
                    text: 'L\'adversaire tire : vous décidez pour votre gardien. Comparez son ARR à la puissance restante du tir.',
                    at: () => dockTarget('duel-opponents-inline')
                },
                {
                    title: 'Capter',
                    text: 'Sur un arrêt net, vous récupérez le ballon. Sur un arrêt de justesse, il est repoussé.',
                    at: choice('up')
                },
                {
                    title: 'Les poings',
                    text: 'Vous arrêtez mieux (+25 %). Mais le ballon repart : suivez la flèche orange.',
                    at: choice('left down')
                },
                {
                    title: 'Arrêt Léviathan',
                    text: 'La parade la plus sûre contre les grosses frappes (ARR +11), pour 22 END. Grisée, elle n\'est pas disponible.',
                    at: choice('right')
                }
            ];
        }

        // Presentation of the whole game, from the title screen or from the pause menu outside the pool.
        function overviewGuideSteps(helpReturns) {
            return [
                {
                    title: 'Le but du jeu',
                    text: 'Menez six nageurs et marquez plus de buts que l\'adversaire. Commencez par le Mode Aventure.',
                    at: '#menu-btn-adventure'
                },
                {
                    title: 'Nage et duels',
                    text: 'On nage et on passe en direct. Au contact, le jeu se fige : tirer, dribbler, passer ou technique.'
                },
                {
                    title: 'Votre légion',
                    text: 'Chaque match rapporte XP et Deniers. Ici, faites progresser, recrutez et équipez vos joueurs.',
                    at: '#menu-btn-locker'
                },
                {
                    title: 'Bonne nage !',
                    text: helpReturns
                        ? 'L\'aide à l\'écran reviendra au prochain match.'
                        : 'Pour revoir l\'aide pendant les matchs, utilisez Comment jouer sur l\'accueil.',
                    at: '#menu-btn-howto'
                }
            ];
        }

        // Steps for the screen the player is on ("Comment jouer" in the pause menu).
        function currentGuideSteps() {
            if (!match || match.state === 'ended' || match.state === 'dialogue') return overviewGuideSteps(false);
            if (match.state === 'tactical') {
                // Only the goalkeeper dock has a two-direction button.
                return document.querySelector('#duel-step-sub:not(.hidden) button[data-sub-dir="left down"]')
                    ? keeperGuideSteps() : duelGuideSteps();
            }
            return matchGuideSteps();
        }

        // First time only. A short stretch of real play always separates two automatic guides.
        function showFirstGuide(key, steps) {
            if (!match || match.guideHold > 0) return;
            const current = match;
            Salle.firstGuide(key, steps).then((shown) => { if (shown) current.guideHold = 60; });
        }

        let sliderLevel = null;
        Salle.init({
            id: 'abyss-ball-mare-nostrum',
            music: false,
            sfx: true,
            onVolume: (volume) => {
                // Moving the slider turns the sound back on; the default (80 %) is the original loudness.
                if (sliderLevel !== null && sliderLevel !== volume.sfx) sfx.setMuted(false);
                sliderLevel = volume.sfx;
                sfx.level = volume.sfx * 1.25;
                updateAudioButton();
            },
            difficulty: true,
            onDifficulty: () => applyDifficulty(),
            controls: [
                ['Nager', 'Z Q S D ou flèches', 'Stick ou croix'],
                ['Passe sur la carte', 'Clic gauche', 'A, viser au stick, A'],
                ['Ordre / duel (avec le ballon)', 'Espace', 'Y'],
                ['Choix dans le duel', 'Flèches ou 1 à 4', 'Croix ou stick'],
                ['Strate : surface / fond', 'R / E', 'LB / RB'],
                ['Annuler, retour', 'Échap', 'B'],
                ['Dialogues, fin de match', 'Entrée ou Espace', 'A'],
                ['Menus, vestiaire, boutique', 'Souris', 'Croix, A, B, LB / RB'],
                ['Plein écran', 'F', '-'],
                ['Pause et réglages', 'Échap', 'Start']
            ],
            onPause: () => {
                clearMovementState(false);
                gpStickVec = { x: 0, y: 0 };
                document.body.classList.add('game-frozen');
            },
            onResume: () => document.body.classList.remove('game-frozen'),
            onTitle: goToTitle,
            canTitle: () => document.getElementById('view-menu').classList.contains('hidden'),
            leaveWarning: 'Un match non terminé est perdu : ni score, ni XP, ni Deniers.\nLe club (effectif, Deniers, Aventure, Coupe) reste sauvegardé.',
            // Start is left to the opening signatures while they play.
            canOpenByPad: () => !(window.SalleIntro && window.SalleIntro.active()),
            // Escape first closes the pass sight or the technique drawer.
            canOpenByKey: () => {
                if (!match) return true;
                if (match.state === 'pass_aim') return false;
                return !(match.state === 'tactical' && isShown('duel-step-sub') && document.getElementById('drawer-back'));
            },
            button: { top: '8px', right: '8px' },
            saveKeys: [SAVE_KEY, MUTE_KEY],
            records: listRecords,
            guide: currentGuideSteps
        });
        document.getElementById('menu-btn-howto').onclick = () => {
            sfx.bubble();
            Salle.resetGuides();
            Salle.guide(overviewGuideSteps(true));
        };
        // Cups won before the records existed are already in the save.
        if (saveData.cupsWon) Salle.best('cups', saveData.cupsWon);

        window.onload = () => {
            updateGlobalHUD();
            renderDiscoveryRibbon();
            startRibbonAutoTicker();
            if (!saveData.hasSeenIntro) {
                openIntroShowcase();
            } else {
                switchView('menu');
            }
        };
    
