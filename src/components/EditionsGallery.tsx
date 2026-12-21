/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState } from 'react';
import { Check, Volume2, VolumeX } from 'lucide-react';
import {
  CARTRIDGES,
  type CartridgeId,
  type GameProgress,
} from '../game/rentGameRules';

interface EditionsGalleryProps {
  activeCartridge: CartridgeId;
  progress: GameProgress;
  onSelectCartridge: (id: CartridgeId) => void;
  onToggleMute: () => void;
}

const COVER_ART: Record<CartridgeId, { src: string; scaleClass: string }> = {
  rent: {
    src: '/src/assets/images/cart_rent_quest_1797846350347.jpg',
    scaleClass: 'scale-[1.48]',
  },
  moto: {
    src: '/src/assets/images/cart_moto_fury_1797846350885.jpg',
    scaleClass: 'scale-[1.24]',
  },
  clues: {
    src: '/src/assets/images/cart_cinema_noir_1797846351732.jpg',
    scaleClass: 'scale-[1.08]',
  },
  gym: {
    src: '/src/assets/images/cart_iron_quest_1797846351108.jpg',
    scaleClass: 'scale-[1.25]',
  },
};

export function EditionsGallery({
  activeCartridge,
  progress,
  onSelectCartridge,
  onToggleMute,
}: EditionsGalleryProps) {
  const [focusedId, setFocusedId] = useState<CartridgeId>(activeCartridge);
  const focusedCart = CARTRIDGES.find((c) => c.id === focusedId) ?? CARTRIDGES[0];

  // Symmetric fan angles & vertical drop for 4 cartridges matching Reference Image 1
  const fanTransforms = [
    { rot: '-9deg', y: '20px', z: 10 },
    { rot: '-3deg', y: '-8px', z: 20 },
    { rot: '3deg', y: '4px', z: 15 },
    { rot: '9deg', y: '22px', z: 10 },
  ];

  return (
    <div
      data-testid="editions-gallery"
      className="relative h-[100dvh] w-full flex flex-col items-center justify-between overflow-hidden px-4 py-6 sm:px-8 sm:py-9 select-none"
      style={{
        backgroundColor: '#f3f2ed',
        backgroundImage:
          'radial-gradient(circle at 50% 34%, #ffffff 0%, #f5f4ef 52%, #e6e4dc 100%)',
      }}
    >
      {/* Top right minimal speaker icon matching Reference 1 */}
      <div className="w-full flex items-center justify-end shrink-0 z-20">
        <button
          type="button"
          onClick={onToggleMute}
          aria-label={progress.muted ? 'Unmute sound' : 'Mute sound'}
          className="w-10 h-10 rounded-full flex items-center justify-center text-[#121214] hover:bg-black/6 cursor-pointer transition-colors"
        >
          {progress.muted ? <VolumeX className="w-6 h-6" /> : <Volume2 className="w-6 h-6" />}
        </button>
      </div>

      {/* Center Hero Title + Fanned Sculpted Cartridges */}
      <div className="flex-1 flex flex-col items-center justify-center gap-8 sm:gap-12 w-full max-w-[1160px] -mt-4">
        <h1
          className="text-[44px] sm:text-[72px] lg:text-[84px] font-extrabold tracking-[-0.045em] leading-[0.95] text-[#0c0c0e] text-center"
          style={{ fontFamily: 'var(--font-display)' }}
        >
          Pocket Arcade
        </h1>

        {/* Horizontal Fan of Sculpted Molded Retro Cartridges */}
        <div className="relative w-full flex items-center justify-center px-2 sm:px-4">
          <div className="grid grid-cols-2 md:flex md:items-center md:justify-center gap-4 md:gap-0 w-full max-w-[420px] md:max-w-none">
            {CARTRIDGES.map((cart, idx) => {
              const isFocused = cart.id === focusedId;
              const isDone = progress.completed[cart.id];
              const art = COVER_ART[cart.id];
              const fan = fanTransforms[idx] ?? fanTransforms[0];

              // Translucent shell gradient matching Reference Image 1
              const shellStyle =
                cart.id === 'rent'
                  ? {
                      background:
                        'linear-gradient(155deg, #e5e5e2 0%, #cacac6 55%, #b1b1ac 100%)',
                      borderColor: '#9c9c97',
                    }
                  : cart.id === 'moto'
                    ? {
                        background:
                          'linear-gradient(155deg, #3f8a62 0%, #245c3f 58%, #153b27 100%)',
                        borderColor: '#113020',
                      }
                    : cart.id === 'clues'
                      ? {
                          background:
                            'linear-gradient(155deg, #2d6de0 0%, #1d51b8 58%, #113582 100%)',
                          borderColor: '#0e2b6b',
                        }
                      : {
                          background:
                            'linear-gradient(155deg, #e86b28 0%, #c9521a 58%, #99390e 100%)',
                          borderColor: '#7a2b08',
                        };

              return (
                <button
                  key={cart.id}
                  type="button"
                  data-cartridge={cart.id}
                  onMouseEnter={() => setFocusedId(cart.id)}
                  onFocus={() => setFocusedId(cart.id)}
                  onClick={() => onSelectCartridge(cart.id)}
                  style={{
                    ...shellStyle,
                    ['--fan-rot' as string]: fan.rot,
                    ['--fan-y' as string]: fan.y,
                    zIndex: isFocused ? 40 : fan.z,
                  }}
                  className={`group relative rounded-t-[10px] rounded-b-[12px] p-2.5 sm:p-3 border-2 md:w-[218px] lg:w-[238px] md:-mx-2 cursor-pointer text-left transition-all duration-200 ease-out focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-black ${
                    isFocused
                      ? 'md:-translate-y-7 md:scale-[1.11] md:rotate-0 shadow-[0_32px_50px_-14px_rgba(0,0,0,0.42),inset_0_2px_0_rgba(255,255,255,0.45)]'
                      : 'md:translate-y-[var(--fan-y)] md:rotate-[var(--fan-rot)] shadow-[0_22px_34px_-12px_rgba(0,0,0,0.34),inset_0_2px_0_rgba(255,255,255,0.3)] hover:md:scale-[1.06]'
                  }`}
                  aria-label={`Play ${cart.title}: ${cart.subtitle}`}
                >
                  {/* Molded top horizontal notch + side grip grooves */}
                  <div className="flex items-center justify-between px-1 mb-1.5">
                    <div aria-hidden="true" className="flex flex-col gap-0.5 opacity-35">
                      <span className="block w-1.5 h-3.5 rounded-full bg-black/40" />
                    </div>
                    <div
                      className={`px-3 py-1 rounded-[4px] border text-center flex-1 mx-2 shadow-[inset_0_2px_4px_rgba(0,0,0,0.22)] ${
                        cart.id === 'rent'
                          ? 'bg-[#d0d0cc] border-black/15 text-[#7c7c77]'
                          : 'bg-black/18 border-white/15 text-white/60'
                      }`}
                    >
                      <span className="font-pixel text-[8px] sm:text-[9px] tracking-[0.22em]">
                        MODRETRO
                      </span>
                    </div>
                    <div aria-hidden="true" className="flex flex-col gap-0.5 opacity-35">
                      <span className="block w-1.5 h-3.5 rounded-full bg-black/40" />
                    </div>
                  </div>

                  {/* Translucent top PCB subtle hint on Moto/Rent */}
                  {cart.id === 'moto' && (
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-x-3 bottom-2 h-8 opacity-20 bg-[repeating-linear-gradient(90deg,#f7c948_0px,#f7c948_3px,transparent_3px,transparent_6px)] rounded-b-[4px]"
                    />
                  )}

                  {/* Recessed square cover artwork label sticker */}
                  <div className="relative rounded-[6px] overflow-hidden bg-black aspect-square border border-black/45 shadow-[inset_0_2px_6px_rgba(0,0,0,0.65)]">
                    <img
                      src={art.src}
                      alt={`${cart.title} cartridge cover art`}
                      referrerPolicy="no-referrer"
                      className={`w-full h-full object-cover ${art.scaleClass}`}
                    />
                    {/* Crisp bottom label strip matching Reference Image 1 */}
                    <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/92 via-black/68 to-transparent px-2.5 pt-5 pb-2 flex items-end justify-between">
                      <div className="flex flex-col min-w-0">
                        <span
                          className="text-sm sm:text-[15px] font-extrabold text-white leading-none truncate"
                          style={{ fontFamily: 'var(--font-display)' }}
                        >
                          {cart.title}
                        </span>
                        <span className="font-pixel text-[6px] text-white/75 tracking-wider mt-1">
                          POCKET ARCADE
                        </span>
                      </div>
                      <span className="font-pixel text-[6px] text-white/80 shrink-0 ml-1">
                        {isDone ? (
                          <span className="inline-flex items-center gap-0.5 text-[#5cd18c]">
                            <Check className="w-2.5 h-2.5" /> OK
                          </span>
                        ) : (
                          cart.code
                        )}
                      </span>
                    </div>
                  </div>

                  {/* Molded downward insert triangle notch */}
                  <div className="flex items-center justify-center pt-2 pb-0.5">
                    <span
                      aria-hidden="true"
                      className={`block w-8 h-5 rounded-b-[4px] flex items-center justify-center ${
                        cart.id === 'rent' ? 'bg-black/10' : 'bg-black/22'
                      }`}
                    >
                      <span
                        className={`border-x-[7px] border-x-transparent border-t-[8px] ${
                          cart.id === 'rent' ? 'border-t-black/32' : 'border-t-black/42'
                        }`}
                      />
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Bottom centered edition title caption matching Reference Image 1 */}
      <div className="flex flex-col items-center gap-1.5 shrink-0 pb-1">
        <button
          type="button"
          onClick={() => onSelectCartridge(focusedCart.id)}
          className="text-2xl sm:text-[34px] font-extrabold tracking-[-0.03em] text-[#0c0c0e] hover:opacity-75 transition-opacity cursor-pointer"
          style={{ fontFamily: 'var(--font-display)' }}
        >
          {focusedCart.title}
        </button>
        <p className="font-silk text-[11px] sm:text-xs text-[#64635d]">
          {focusedCart.subtitle} · Tap any cartridge to insert into console
        </p>
      </div>
    </div>
  );
}
