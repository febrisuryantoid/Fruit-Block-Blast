
import React, { useState, useEffect } from 'react';
import { ScreenState, LevelData, Boosters, BoosterType } from './types';
import { INITIAL_LEVELS, COLORS } from './constants';
import { Button } from './components/Button';
import { GameScreen } from './screens/GameScreen';
import { SoundManager, MusicManager } from './utils/audio';
import { Play, Star, Lock, RefreshCw, Menu, Volume2, VolumeX, Trophy, Gift, Award, X, Coins, Music, ShoppingCart, Bomb, Hammer, Shuffle, Video } from 'lucide-react';

interface HighScoreEntry {
  date: string;
  score: number;
}

// --- Floating Background Component ---
const FloatingBackground = () => {
  const [items, setItems] = useState<Array<{id: number, left: number, delay: number, duration: number, icon: string, size: number}>>([]);
  
  useEffect(() => {
    // Determine number of items based on screen width for proportionality
    // Mobile (<768px): 12 items, Desktop: 20 items
    const isMobile = window.innerWidth < 768;
    const count = isMobile ? 12 : 20;
    
    const fruits = ['🍎', '🍌', '🍇', '🍉', '🍍', '🍓', '🍊', '🍒', '🥝'];
    
    const newItems = Array.from({ length: count }, (_, i) => {
      // Create neat lanes: Divide width into 'count' sections
      const laneWidth = 100 / count;
      // Position is base of lane + randomized offset within that lane
      // This ensures they cover the width evenly without clustering
      const left = (i * laneWidth) + (Math.random() * (laneWidth * 0.6) + (laneWidth * 0.2)); 
      
      return {
        id: i,
        left, // Percentage 0-100
        // Negative delay simulates that animation has already been running for X seconds.
        // This ensures the screen is full of floating fruits immediately upon load.
        delay: -(Math.random() * 20), 
        duration: 15 + Math.random() * 10, // Slow, relaxing float (15-25s)
        icon: fruits[Math.floor(Math.random() * fruits.length)],
        size: isMobile ? (24 + Math.random() * 12) : (32 + Math.random() * 24) // Responsive sizes
      };
    });
    
    // Shuffle the array so adjacent fruits aren't always in sequential order in the DOM
    setItems(newItems.sort(() => Math.random() - 0.5));
  }, []);

  return (
    <div className="absolute inset-0 overflow-hidden pointer-events-none z-0">
      {items.map((item) => (
        <div
          key={item.id}
          className="absolute bottom-[-60px]"
          style={{
            left: `${item.left}%`,
            fontSize: `${item.size}px`,
            animation: `floatUp ${item.duration}s linear infinite`,
            animationDelay: `${item.delay}s`,
            opacity: 0 // Animation keyframes handle opacity fade in/out
          }}
        >
          {item.icon}
        </div>
      ))}
    </div>
  );
};

export const App: React.FC = () => {
  const [screen, setScreen] = useState<ScreenState>('SPLASH');
  const [levels, setLevels] = useState<LevelData[]>(INITIAL_LEVELS);
  const [currentLevelId, setCurrentLevelId] = useState<number>(1);
  const [gameResult, setGameResult] = useState<{score: number, stars: number} | null>(null);
  const [isMuted, setIsMuted] = useState(false);
  const [currentTrackIdx, setCurrentTrackIdx] = useState(0); 
  
  // Data Persistence State
  const [coins, setCoins] = useState<number>(0);
  const [highScores, setHighScores] = useState<HighScoreEntry[]>([]);
  const [lastRewardTime, setLastRewardTime] = useState<number>(0);
  
  // Inventory State (New)
  const [boosters, setBoosters] = useState<Boosters>({ BOMB: 1, HAMMER: 1, SHUFFLE: 1 });

  // Modal State
  const [showRewardModal, setShowRewardModal] = useState(false);
  const [showHighscoreModal, setShowHighscoreModal] = useState(false);
  const [showMusicModal, setShowMusicModal] = useState(false);
  const [showShopModal, setShowShopModal] = useState(false);

  // Shop Prices
  const PRICES = {
    HAMMER: 100,
    SHUFFLE: 150,
    BOMB: 200
  };

  // --- Load Data on Mount (Run Once) ---
  useEffect(() => {
    const savedCoins = localStorage.getItem('fbb_coins');
    const savedScores = localStorage.getItem('fbb_highscores');
    const savedReward = localStorage.getItem('fbb_last_reward');
    const savedLevels = localStorage.getItem('fbb_levels');
    const savedBoosters = localStorage.getItem('fbb_boosters');

    if (savedCoins) setCoins(parseInt(savedCoins));
    if (savedScores) setHighScores(JSON.parse(savedScores));
    if (savedReward) setLastRewardTime(parseInt(savedReward));
    if (savedLevels) {
      try {
        const parsedLevels = JSON.parse(savedLevels);
        if (Array.isArray(parsedLevels) && parsedLevels.length > 0) {
           setLevels(parsedLevels);
        }
      } catch (e) {
        console.error("Failed to load levels", e);
      }
    }
    if (savedBoosters) {
      try {
        setBoosters(JSON.parse(savedBoosters));
      } catch(e) {}
    }
  }, []);

  // --- Splash Screen Timer ---
  useEffect(() => {
    if (screen === 'SPLASH') {
      const timer = setTimeout(() => setScreen('HOME'), 2000);
      return () => clearTimeout(timer);
    }
  }, [screen]);

  // --- Helper: Full Screen ---
  const enterFullScreen = () => {
    const element = document.documentElement;
    if (element.requestFullscreen) {
      element.requestFullscreen().catch((err) => console.warn(err));
    } else if ((element as any).webkitRequestFullscreen) {
      (element as any).webkitRequestFullscreen();
    }
  };

  // --- Data Helpers ---
  const updateCoins = (amount: number) => {
    const newAmount = coins + amount;
    setCoins(newAmount);
    localStorage.setItem('fbb_coins', newAmount.toString());
  };

  const updateBoosters = (newBoosters: Boosters) => {
    setBoosters(newBoosters);
    localStorage.setItem('fbb_boosters', JSON.stringify(newBoosters));
  };

  const consumeBooster = (type: BoosterType) => {
    if (boosters[type] > 0) {
      updateBoosters({ ...boosters, [type]: boosters[type] - 1 });
      return true;
    }
    return false;
  };

  const buyBooster = (type: BoosterType) => {
    const price = PRICES[type];
    if (coins >= price) {
      SoundManager.play('win'); // Cha-ching!
      updateCoins(-price);
      updateBoosters({ ...boosters, [type]: boosters[type] + 1 });
      return true;
    } else {
      SoundManager.play('invalid');
      return false;
    }
  };

  const saveScore = (score: number) => {
    const newEntry: HighScoreEntry = { date: new Date().toLocaleDateString('id-ID'), score };
    const newScores = [...highScores, newEntry]
      .sort((a, b) => b.score - a.score)
      .slice(0, 5); 
    setHighScores(newScores);
    localStorage.setItem('fbb_highscores', JSON.stringify(newScores));
  };

  const updateLevels = (newLevels: LevelData[]) => {
    setLevels(newLevels);
    localStorage.setItem('fbb_levels', JSON.stringify(newLevels));
  };

  // --- Audio ---
  const toggleAudio = () => {
    const newState = !isMuted;
    setIsMuted(newState);
    SoundManager.isMuted = newState;
    MusicManager.setMute(newState);
    if (!newState) {
      SoundManager.play('click');
      if (screen !== 'SPLASH') MusicManager.start();
    }
  };

  const selectMusic = (index: number) => {
    MusicManager.setTrack(index);
    setCurrentTrackIdx(index);
    SoundManager.play('click');
  };

  // --- Game Flow ---
  const startLevel = (levelId: number) => {
    SoundManager.play('click');
    MusicManager.start(); 
    setCurrentLevelId(levelId);
    setScreen('GAME');
  };

  const handleWin = (score: number, stars: number) => {
    SoundManager.play('win');
    const newLevels = levels.map(l => {
      if (l.id === currentLevelId) return { ...l, stars: Math.max(l.stars, stars) };
      if (l.id === currentLevelId + 1) return { ...l, unlocked: true };
      return l;
    });
    updateLevels(newLevels);
    const coinReward = stars * 10;
    updateCoins(coinReward);
    saveScore(score);
    setGameResult({ score, stars });
    setScreen('WIN');
  };

  const handleGameOver = (score: number) => {
    SoundManager.play('gameover');
    saveScore(score);
    setGameResult({ score, stars: 0 });
    setScreen('GAME_OVER');
  };

  // --- Reward Logic ---
  const canClaimReward = () => {
    const now = Date.now();
    const oneDay = 24 * 60 * 60 * 1000;
    return now - lastRewardTime > oneDay;
  };

  const claimReward = () => {
    if (canClaimReward()) {
      const reward = 200; // Increased daily reward
      updateCoins(reward);
      const now = Date.now();
      setLastRewardTime(now);
      localStorage.setItem('fbb_last_reward', now.toString());
      SoundManager.play('win');
      setShowRewardModal(false);
    }
  };

  const watchAdForCoins = () => {
    // Simulation
    SoundManager.play('click');
    // Add small delay to simulate processing
    setTimeout(() => {
       updateCoins(50);
       SoundManager.play('win');
    }, 500);
  };

  // --- Screens ---

  const renderSplash = () => (
    <div className={`flex flex-col items-center justify-center h-full relative overflow-hidden ${COLORS.background}`}>
       <div className="absolute inset-0 bg-[url('https://www.transparenttextures.com/patterns/cubes.png')] opacity-10"></div>
       <div className="flex flex-col items-center gap-0 animate-pop">
          <h1 className="text-6xl font-black text-[#ec4899] candy-text tracking-wider rotate-[-3deg]">FRUIT</h1>
          <h1 className="text-6xl font-black text-[#fbbf24] candy-text tracking-wider rotate-[2deg] -mt-2">BLOCK</h1>
          <h1 className="text-6xl font-black text-[#3b82f6] candy-text tracking-wider rotate-[-2deg] -mt-2">BLAST</h1>
       </div>
    </div>
  );

  const renderHome = () => (
    <div className={`flex flex-col items-center h-full relative overflow-hidden ${COLORS.background}`}>
       <FloatingBackground />
       <div className="absolute bottom-0 w-full h-48 pointer-events-none z-0">
          <div className="cloud-shape absolute bottom-[-50px] left-[-50px] w-60 h-60"></div>
          <div className="cloud-shape absolute bottom-[-30px] right-[-50px] w-64 h-64"></div>
       </div>

       {/* Coin Display with Shop Button */}
       <div 
         className="absolute top-safe left-6 z-20 bg-black/20 backdrop-blur-md pl-4 pr-1 py-1 rounded-full flex items-center gap-2 border-2 border-white/20 cursor-pointer hover:bg-black/30 transition-colors active:scale-95"
         onClick={() => { SoundManager.play('click'); setShowShopModal(true); }}
       >
          <Coins size={20} className="text-yellow-400 fill-yellow-400" />
          <span className="text-white font-black text-lg mr-2">{coins}</span>
          <div className="bg-green-500 rounded-full p-1">
             <ShoppingCart size={14} className="text-white" />
          </div>
       </div>

       <div className="flex-1 flex flex-col items-center justify-center w-full max-w-md z-10 relative mt-[-20px]">
          <div className="flex flex-col items-center gap-0 mb-16 animate-pop hover:scale-105 transition-transform duration-500 cursor-pointer">
             <h1 className="text-7xl font-black text-[#ec4899] candy-text drop-shadow-xl rotate-[-3deg] z-30">FRUIT</h1>
             <h1 className="text-7xl font-black text-[#fbbf24] candy-text drop-shadow-xl rotate-[2deg] z-20 -mt-5">BLOCK</h1>
             <h1 className="text-7xl font-black text-[#3b82f6] candy-text drop-shadow-xl rotate-[-2deg] z-10 -mt-5">BLAST</h1>
          </div>
          
          <div className="w-64 mb-10 relative">
             <div className="absolute inset-0 bg-yellow-400 rounded-full blur-xl opacity-40 animate-pulse"></div>
             <Button 
               variant="start" 
               size="xl" 
               onClick={() => { 
                 SoundManager.play('click'); 
                 enterFullScreen(); 
                 setScreen('LEVEL_SELECT'); 
               }} 
               className="w-full shadow-2xl hover:scale-105 active:scale-95 transition-transform z-10"
             >
               MULAI
             </Button>
          </div>

          <div className="flex gap-4">
             <div className="relative">
                <Button variant="icon" size="icon" onClick={() => { SoundManager.play('click'); setShowRewardModal(true); }}>
                    <Gift size={24} className={canClaimReward() ? "animate-bounce" : ""} />
                </Button>
                {canClaimReward() && <div className="absolute -top-1 -right-1 w-4 h-4 bg-red-500 rounded-full border-2 border-white animate-pulse" />}
             </div>
             
             <Button variant="icon" size="icon" onClick={() => { SoundManager.play('click'); setShowHighscoreModal(true); }}>
                <Trophy size={24} />
             </Button>
             
             <Button variant="icon" size="icon" onClick={() => { SoundManager.play('click'); setShowShopModal(true); }}>
                <ShoppingCart size={24} />
             </Button>

             <Button variant="icon" size="icon" onClick={() => { SoundManager.play('click'); setShowMusicModal(true); }}>
                <Music size={24} />
             </Button>

             <Button variant="icon" size="icon" onClick={toggleAudio}>
                {isMuted ? <VolumeX size={24} /> : <Volume2 size={24} />}
             </Button>
          </div>
       </div>
    </div>
  );

  const renderLevelSelect = () => (
    <div className={`flex flex-col h-full ${COLORS.background}`}>
      <div className="pt-safe px-6 pb-4 flex items-center justify-between z-10">
        <Button variant="icon" size="icon" onClick={() => { SoundManager.play('click'); setScreen('HOME'); }}>
           <Menu size={24} />
        </Button>
        <h2 className="text-4xl font-black text-[#fbbf24] candy-text tracking-wide">PILIH LEVEL</h2>
        <div className="w-12"></div> 
      </div>
      <div className="flex-1 overflow-y-auto px-6 py-4 pb-12">
        <div className="grid grid-cols-4 gap-4 max-w-md mx-auto">
          {levels.map((level) => (
            <button
              key={level.id}
              disabled={!level.unlocked}
              onClick={() => startLevel(level.id)}
              className={`
                aspect-square rounded-2xl flex flex-col items-center justify-center relative transition-all duration-200
                border-b-[4px] shadow-sm
                ${level.unlocked 
                  ? 'bg-gradient-to-br from-purple-400 to-purple-600 border-purple-800 text-white active:translate-y-1 active:shadow-none' 
                  : 'bg-black/20 border-black/10 text-white/40'
                }
              `}
            >
              {level.unlocked ? (
                <>
                  <span className="text-2xl font-black drop-shadow-md font-display">{level.id}</span>
                  <div className="flex gap-0.5 mt-0.5">
                     {[1,2,3].map(s => (
                        <Star key={s} size={10} className={s <= level.stars ? "fill-yellow-300 text-yellow-300" : "text-black/20 fill-black/20"} />
                     ))}
                  </div>
                </>
              ) : (
                <Lock size={20} />
              )}
            </button>
          ))}
        </div>
      </div>
    </div>
  );

  const renderWin = () => (
    <div className="flex flex-col items-center justify-center h-full px-6 relative z-50 bg-black/70 backdrop-blur-sm">
       <div className="bg-[#a855f7] rounded-[40px] p-8 w-full max-w-sm flex flex-col items-center shadow-2xl animate-pop border-[6px] border-white ring-8 ring-purple-900/30 relative overflow-visible mt-12">
          <div className="absolute -top-16 left-1/2 -translate-x-1/2">
             <div className="relative">
                <Star size={120} className="fill-yellow-400 text-yellow-600 drop-shadow-lg animate-float" />
                <Star size={80} className="absolute top-8 -left-16 fill-yellow-400 text-yellow-600 drop-shadow-lg scale-90 rotate-[-15deg]" />
                <Star size={80} className="absolute top-8 -right-16 fill-yellow-400 text-yellow-600 drop-shadow-lg scale-90 rotate-[15deg]" />
             </div>
          </div>
          <div className="mt-16 text-center w-full">
             <h2 className="text-5xl font-black text-[#fbbf24] candy-text mb-1">MENANG!</h2>
             <div className="bg-[#7e22ce] rounded-2xl p-4 mt-4 w-full border-2 border-[#9333ea] shadow-inner">
                <div className="flex justify-between items-end mb-2 border-b border-white/10 pb-2">
                   <span className="text-purple-200 font-bold text-sm">LEVEL</span>
                   <span className="text-2xl font-black text-white">{currentLevelId}</span>
                </div>
                <div className="flex justify-between items-end">
                   <span className="text-purple-200 font-bold text-sm">SKOR</span>
                   <span className="text-2xl font-black text-yellow-300">{gameResult?.score}</span>
                </div>
             </div>
          </div>
          <div className="flex gap-4 w-full mt-8">
             <Button fullWidth variant="icon" onClick={() => { SoundManager.play('click'); setScreen('HOME'); }}>
                <Menu size={28} />
             </Button>
             <Button fullWidth variant="start" onClick={() => startLevel(currentLevelId + 1)}>
                <Play size={32} fill="white" />
             </Button>
          </div>
       </div>
    </div>
  );

  const renderGameOver = () => (
    <div className="flex flex-col items-center justify-center h-full px-6 relative z-50 bg-black/70 backdrop-blur-sm">
       <div className="bg-[#a855f7] rounded-[40px] p-8 w-full max-w-sm flex flex-col items-center shadow-2xl animate-pop border-[6px] border-white ring-8 ring-purple-900/30 relative">
          <div className="absolute -top-12 bg-white rounded-full p-4 shadow-lg border-4 border-purple-200">
             <div className="text-6xl grayscale opacity-80">😢</div>
          </div>
          <h2 className="text-4xl font-black text-[#f87171] candy-text mt-12 mb-2">YAH, GAGAL...</h2>
          <p className="text-purple-100 font-bold mb-8 text-center px-4">Jangan menyerah! Coba lagi ya!</p>
          <div className="bg-black/20 rounded-xl p-3 w-full mb-6 flex justify-between items-center px-6">
              <span className="text-white/70 font-bold">SKOR</span>
              <span className="text-2xl font-black text-white">{gameResult?.score}</span>
          </div>
          <div className="flex gap-4 w-full">
             <Button fullWidth variant="icon" onClick={() => { SoundManager.play('click'); setScreen('HOME'); }}>
                <Menu size={28} />
             </Button>
             <Button fullWidth variant="start" onClick={() => startLevel(currentLevelId)}>
                <RefreshCw size={28} />
             </Button>
          </div>
       </div>
    </div>
  );

  // --- Modals ---

  const ShopModal = () => (
    <div className="fixed inset-0 z-[100] bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-white rounded-[40px] p-6 w-full max-w-sm flex flex-col items-center shadow-2xl animate-pop relative border-[8px] border-purple-500">
        <button 
          onClick={() => setShowShopModal(false)}
          className="absolute top-4 right-4 text-gray-400 hover:text-gray-600"
        >
          <X size={28} />
        </button>

        <div className="flex items-center gap-2 mb-2">
           <ShoppingCart size={32} className="text-purple-500" />
           <h2 className="text-3xl font-black text-purple-500 font-display candy-text-sm">TOKO</h2>
        </div>

        {/* Current Balance */}
        <div className="bg-yellow-100 rounded-full px-6 py-2 border-4 border-yellow-300 flex items-center gap-2 mb-6">
           <Coins size={24} className="text-yellow-500 fill-yellow-500" />
           <span className="text-2xl font-black text-yellow-600">{coins}</span>
        </div>
        
        <div className="w-full flex flex-col gap-3 mb-4 overflow-y-auto max-h-[50vh]">
          {/* Free Coins Item */}
          <div className="w-full p-3 rounded-2xl bg-gradient-to-r from-green-50 to-green-100 border-2 border-green-200 flex justify-between items-center shadow-sm">
             <div className="flex items-center gap-3">
                <div className="w-12 h-12 bg-green-500 rounded-xl flex items-center justify-center text-white shadow-md">
                   <Video size={24} />
                </div>
                <div className="flex flex-col items-start">
                   <span className="font-black text-green-700 leading-tight">KOIN GRATIS</span>
                   <span className="text-xs font-bold text-green-600">Nonton Iklan</span>
                </div>
             </div>
             <Button size="sm" onClick={watchAdForCoins} className="!px-3 !py-1 !bg-green-500 !border-green-700">
               +50 🪙
             </Button>
          </div>

          {[
            { id: 'HAMMER' as const, name: 'Palu', icon: <Hammer />, price: PRICES.HAMMER, desc: "Hancurkan 1 blok", color: 'blue' },
            { id: 'SHUFFLE' as const, name: 'Acak', icon: <Shuffle />, price: PRICES.SHUFFLE, desc: "Acak pilihan balok", color: 'emerald' },
            { id: 'BOMB' as const, name: 'Bom', icon: <Bomb />, price: PRICES.BOMB, desc: "Ledakkan area 3x3", color: 'rose' },
          ].map(item => (
             <div key={item.id} className="w-full p-3 rounded-2xl bg-gray-50 border-2 border-gray-200 flex justify-between items-center relative overflow-hidden">
                <div className="flex items-center gap-3 relative z-10">
                   <div className={`w-12 h-12 rounded-xl flex items-center justify-center text-white shadow-md bg-${item.color}-500`}>
                      {item.icon}
                   </div>
                   <div className="flex flex-col items-start">
                      <span className="font-black text-gray-700 leading-tight">{item.name}</span>
                      <span className="text-xs font-bold text-gray-400">{item.desc}</span>
                      <span className="text-xs font-black text-purple-500 mt-0.5">Miliki: {boosters[item.id]}</span>
                   </div>
                </div>
                <Button 
                   size="sm" 
                   disabled={coins < item.price}
                   onClick={() => buyBooster(item.id)} 
                   className={coins < item.price ? "!bg-gray-400 !border-gray-600 opacity-50" : "!bg-yellow-400 !border-yellow-600 !text-yellow-900"}
                >
                   {item.price} 🪙
                </Button>
             </div>
          ))}
        </div>

        <Button variant="secondary" fullWidth onClick={() => setShowShopModal(false)}>TUTUP</Button>
      </div>
    </div>
  );

  const RewardModal = () => (
    <div className="fixed inset-0 z-[100] bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-white rounded-[40px] p-8 w-full max-w-sm flex flex-col items-center shadow-2xl animate-pop relative border-[8px] border-[#a855f7]">
        <button 
          onClick={() => setShowRewardModal(false)}
          className="absolute top-4 right-4 text-gray-400 hover:text-gray-600"
        >
          <X size={28} />
        </button>

        <h2 className="text-3xl font-black text-[#a855f7] mb-6 font-display text-center leading-tight">HADIAH HARIAN</h2>
        
        <div className="w-32 h-32 bg-yellow-100 rounded-full flex items-center justify-center mb-6 relative border-4 border-yellow-300">
          <div className="absolute inset-0 animate-spin-slow bg-[url('https://www.transparenttextures.com/patterns/cubes.png')] opacity-20 rounded-full"></div>
          <Gift size={64} className="text-[#a855f7] animate-bounce relative z-10" />
        </div>

        {canClaimReward() ? (
          <>
            <p className="text-gray-500 font-bold mb-6 text-center">Ambil hadiah koin gratismu sekarang!</p>
            <div className="bg-yellow-50 px-6 py-3 rounded-xl border-2 border-yellow-200 mb-6 flex items-center gap-2">
              <Coins size={24} className="text-yellow-500 fill-yellow-500" />
              <span className="text-2xl font-black text-yellow-600">+200</span>
            </div>
            <Button variant="start" fullWidth onClick={claimReward}>AMBIL</Button>
          </>
        ) : (
          <>
            <p className="text-gray-500 font-bold mb-6 text-center">Hadiah sudah diambil.<br/>Kembali lagi besok!</p>
            <Button variant="secondary" fullWidth onClick={() => setShowRewardModal(false)}>TUTUP</Button>
          </>
        )}
      </div>
    </div>
  );

  const HighscoreModal = () => (
    <div className="fixed inset-0 z-[100] bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-white rounded-[40px] p-6 w-full max-w-sm flex flex-col items-center shadow-2xl animate-pop relative border-[8px] border-[#3b82f6]">
        <button 
          onClick={() => setShowHighscoreModal(false)}
          className="absolute top-4 right-4 text-gray-400 hover:text-gray-600"
        >
          <X size={28} />
        </button>

        <Trophy size={48} className="text-yellow-400 fill-yellow-400 mb-2 drop-shadow-md" />
        <h2 className="text-3xl font-black text-[#3b82f6] mb-6 font-display candy-text-sm text-center">SKOR TERTINGGI</h2>
        
        <div className="w-full bg-blue-50 rounded-2xl p-4 mb-6 border-2 border-blue-100 min-h-[200px]">
          {highScores.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-blue-300 gap-2">
              <Award size={32} />
              <p className="font-bold">Belum ada skor</p>
            </div>
          ) : (
            <div className="flex flex-col gap-2">
              {highScores.map((entry, idx) => (
                <div key={idx} className="flex items-center justify-between bg-white p-3 rounded-xl shadow-sm border border-blue-100">
                  <div className="flex items-center gap-3">
                    <div className={`w-8 h-8 rounded-full flex items-center justify-center font-black text-white ${idx === 0 ? 'bg-yellow-400' : idx === 1 ? 'bg-gray-400' : idx === 2 ? 'bg-orange-400' : 'bg-blue-300'}`}>
                      {idx + 1}
                    </div>
                    <span className="text-xs text-gray-400 font-bold">{entry.date}</span>
                  </div>
                  <span className="text-xl font-black text-blue-600">{entry.score}</span>
                </div>
              ))}
            </div>
          )}
        </div>

        <Button variant="secondary" fullWidth onClick={() => setShowHighscoreModal(false)}>TUTUP</Button>
      </div>
    </div>
  );

  const MusicModal = () => (
    <div className="fixed inset-0 z-[100] bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-white rounded-[40px] p-6 w-full max-w-sm flex flex-col items-center shadow-2xl animate-pop relative border-[8px] border-green-500">
        <button 
          onClick={() => setShowMusicModal(false)}
          className="absolute top-4 right-4 text-gray-400 hover:text-gray-600"
        >
          <X size={28} />
        </button>

        <Music size={48} className="text-green-500 fill-green-500 mb-2 drop-shadow-md" />
        <h2 className="text-3xl font-black text-green-500 mb-6 font-display candy-text-sm text-center">PILIH MUSIK</h2>
        
        <div className="w-full flex flex-col gap-3 mb-6">
          {MusicManager.tracks.map((track, idx) => (
            <button
              key={idx}
              onClick={() => selectMusic(idx)}
              className={`
                w-full p-4 rounded-xl font-bold text-lg flex justify-between items-center transition-all border-b-4
                ${currentTrackIdx === idx 
                  ? 'bg-green-500 text-white border-green-700 shadow-md transform scale-105' 
                  : 'bg-gray-100 text-gray-600 border-gray-300 hover:bg-gray-200'}
              `}
            >
              <span>{track.name}</span>
              {currentTrackIdx === idx && <Music size={20} className="animate-bounce" />}
            </button>
          ))}
        </div>

        <Button variant="secondary" fullWidth onClick={() => setShowMusicModal(false)}>TUTUP</Button>
      </div>
    </div>
  );

  return (
    <div className={`w-screen h-screen overflow-hidden font-sans select-none text-slate-800`}>
      {screen === 'SPLASH' && renderSplash()}
      {screen === 'HOME' && renderHome()}
      {screen === 'LEVEL_SELECT' && renderLevelSelect()}
      {screen === 'GAME' && (
        <GameScreen 
          level={levels.find(l => l.id === currentLevelId)!} 
          bestScore={highScores[0]?.score || 0}
          onWin={handleWin}
          onGameOver={handleGameOver}
          onExit={() => { SoundManager.play('click'); setScreen('LEVEL_SELECT'); }}
          onAddCoins={updateCoins}
          boosters={boosters}
          onConsumeBooster={consumeBooster}
          onBuyBooster={buyBooster}
          coins={coins}
        />
      )}
      {screen === 'WIN' && renderWin()}
      {screen === 'GAME_OVER' && renderGameOver()}
      
      {showRewardModal && <RewardModal />}
      {showHighscoreModal && <HighscoreModal />}
      {showMusicModal && <MusicModal />}
      {showShopModal && <ShopModal />}
    </div>
  );
};
