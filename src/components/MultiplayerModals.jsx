import React, { useState } from 'react';
import {
  Bike,
  Car,
  Check,
  Copy,
  Crown,
  LogOut,
  Play,
  RotateCcw,
  Trophy,
  Users,
  X,
} from 'lucide-react';
import { soundEngine } from '../utils/soundEngine';

export function MultiplayerLobbyModal({
  isOpen,
  onClose,
  roomCode,
  isHost,
  statusText,
  errorText,
  players,
  nickname,
  onNicknameChange,
  onCreateRoom,
  onJoinRoom,
  onStartRace,
  onLeaveRoom,
}) {
  const [joinCodeInput, setJoinCodeInput] = useState('');
  const [copied, setCopied] = useState(false);

  if (!isOpen) return null;

  const inRoom = Boolean(roomCode);

  const handleCopy = () => {
    if (!roomCode) return;
    navigator.clipboard?.writeText(roomCode).catch(() => {});
    soundEngine.playClick();
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-slate-900/35 backdrop-blur-md p-3 sm:p-5">
      <div className="w-full max-w-lg max-h-[92dvh] overflow-y-auto rounded-3xl border border-[#E2DFD7] bg-[#FAF9F6]/95 backdrop-blur-md shadow-2xl text-[#1E293B]">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-[#E2DFD7] bg-[#F5F3EE]">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-blue-50 text-blue-600">
              <Users className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-black uppercase tracking-tight">
                Race With Friends
              </h2>
              <div className="text-[11px] font-semibold text-[#64748B]">
                Peer-to-Peer WebRTC · Up to 4 Racers
              </div>
            </div>
          </div>

          <button
            onClick={() => {
              soundEngine.playClick();
              onClose();
            }}
            className="p-2 rounded-xl bg-[#EDEAE2] hover:bg-[#E2DFD7] text-[#1E293B] transition cursor-pointer"
            aria-label="Close multiplayer lobby"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          {/* Player Nickname */}
          {!inRoom && (
            <div>
              <label className="block text-[11px] font-bold uppercase tracking-wider text-[#64748B] mb-1">
                Your Racer Name
              </label>
              <input
                type="text"
                maxLength={14}
                value={nickname}
                onChange={(e) => onNicknameChange(e.target.value)}
                placeholder="Enter Nickname"
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#F5F3EE] border border-[#E2DFD7] text-sm font-bold text-[#1E293B] focus:outline-none focus:border-blue-500"
              />
            </div>
          )}

          {errorText && (
            <div className="px-3.5 py-2.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-bold">
              {errorText}
            </div>
          )}

          {!inRoom && statusText && (
            <div className="px-3.5 py-2 rounded-xl bg-blue-50 border border-blue-200 text-blue-700 text-xs font-bold text-center">
              {statusText}
            </div>
          )}

          {!inRoom ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {/* Create Room Card */}
              <div className="p-4 rounded-2xl border border-[#E2DFD7] bg-[#F5F3EE] flex flex-col justify-between gap-3">
                <div>
                  <div className="text-sm font-black text-[#1E293B]">Create Room</div>
                  <p className="text-xs text-[#64748B] mt-1">
                    Host a private highway room and share the 5-character code.
                  </p>
                </div>
                <button
                  onClick={() => {
                    soundEngine.playClick();
                    onCreateRoom();
                  }}
                  className="w-full py-2.5 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 text-white font-black text-xs uppercase tracking-wider hover:brightness-105 cursor-pointer shadow-md shadow-blue-600/20"
                >
                  Create Room
                </button>
              </div>

              {/* Join Room Card */}
              <div className="p-4 rounded-2xl border border-[#E2DFD7] bg-[#F5F3EE] flex flex-col justify-between gap-3">
                <div>
                  <div className="text-sm font-black text-[#1E293B]">Join Room</div>
                  <input
                    type="text"
                    maxLength={5}
                    value={joinCodeInput}
                    onChange={(e) =>
                      setJoinCodeInput(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ''))
                    }
                    placeholder="CODE (e.g. TR74K)"
                    className="mt-2 w-full px-3 py-2 rounded-xl bg-white border border-[#E2DFD7] text-center font-black tracking-widest text-sm uppercase text-[#1E293B] focus:outline-none focus:border-blue-500"
                  />
                </div>
                <button
                  onClick={() => {
                    soundEngine.playClick();
                    onJoinRoom(joinCodeInput);
                  }}
                  className="w-full py-2.5 rounded-xl bg-gradient-to-r from-orange-500 to-rose-500 text-white font-black text-xs uppercase tracking-wider hover:brightness-105 cursor-pointer shadow-md shadow-rose-500/20"
                >
                  Join Race
                </button>
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              {/* Room Code Display + Copy Room Code */}
              <div className="flex items-center justify-between gap-2 px-4 py-3 rounded-2xl bg-[#F5F3EE] border border-[#E2DFD7]">
                <div>
                  <div className="text-[10px] font-bold uppercase tracking-widest text-[#64748B]">
                    Share 5-Char Room Code
                  </div>
                  <div className="text-2xl sm:text-3xl font-black tracking-[0.2em] text-blue-600">
                    {roomCode}
                  </div>
                  <div className="text-[11px] text-[#64748B] mt-0.5">
                    Friends can paste this code in Join Room
                  </div>
                </div>
                <button
                  onClick={handleCopy}
                  className="flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-xs font-bold text-white transition cursor-pointer shrink-0"
                >
                  {copied ? (
                    <>
                      <Check className="w-4 h-4" />
                      Copied!
                    </>
                  ) : (
                    <>
                      <Copy className="w-4 h-4" />
                      Copy Code
                    </>
                  )}
                </button>
              </div>

              {statusText && (
                <div className="text-xs font-bold text-center text-blue-600">
                  {statusText}
                </div>
              )}

              {/* Connected Racers List */}
              <div className="space-y-2">
                <div className="text-xs font-black uppercase tracking-wider text-[#64748B]">
                  Connected Racers ({players.length}/4)
                </div>
                <div className="space-y-1.5 max-h-44 overflow-y-auto">
                  {players.map((p) => (
                    <div
                      key={p.id}
                      className="flex items-center justify-between px-3.5 py-2.5 rounded-xl bg-[#F5F3EE] border border-[#E2DFD7]"
                    >
                      <div className="flex items-center gap-2.5">
                        <span
                          className="w-3.5 h-3.5 rounded-full border border-slate-300"
                          style={{ backgroundColor: p.vehicleColor || '#2563eb' }}
                        />
                        <span className="font-bold text-sm text-[#1E293B]">
                          {p.name}
                        </span>
                        {p.isHost && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 text-[10px] font-black">
                            <Crown className="w-3 h-3" />
                            HOST
                          </span>
                        )}
                      </div>

                      <div className="flex items-center gap-2 text-xs font-bold text-[#64748B]">
                        {p.vehicleMode === 'bike' ? (
                          <Bike className="w-4 h-4 text-orange-500" />
                        ) : (
                          <Car className="w-4 h-4 text-blue-600" />
                        )}
                        <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-700 text-[10px] font-black">
                          READY
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Lobby Actions */}
              <div className="flex gap-2.5">
                <button
                  onClick={() => {
                    soundEngine.playClick();
                    onLeaveRoom();
                  }}
                  className="px-4 py-3 rounded-xl bg-[#EDEAE2] hover:bg-[#E2DFD7] text-[#1E293B] font-bold text-xs uppercase tracking-wider flex items-center gap-1.5 cursor-pointer"
                >
                  <LogOut className="w-4 h-4" />
                  Leave
                </button>

                {isHost ? (
                  <button
                    onClick={() => {
                      soundEngine.playClick();
                      onStartRace();
                    }}
                    className="flex-1 py-3 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 text-white font-black text-sm uppercase tracking-wider shadow-lg shadow-blue-600/25 hover:brightness-105 transition flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <Play className="w-4 h-4 fill-current" />
                    Start Multiplayer Race
                  </button>
                ) : (
                  <div className="flex-1 py-3 rounded-xl bg-[#EDEAE2] text-[#64748B] font-bold text-xs uppercase tracking-wider flex items-center justify-center">
                    Waiting for Host to Start...
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export function MultiplayerPodiumModal({
  isOpen,
  rankings,
  myId,
  isHost,
  winnerBonus,
  onPlayRematch,
  onLeaveToMenu,
}) {
  if (!isOpen) return null;

  const rankLabels = ['1ST', '2ND', '3RD', '4TH'];
  const rankColors = [
    'bg-amber-100 text-amber-800 border-amber-300',
    'bg-slate-200 text-slate-700 border-slate-300',
    'bg-orange-100 text-orange-800 border-orange-300',
    'bg-[#EDEAE2] text-[#64748B] border-[#E2DFD7]',
  ];

  const amWinner = rankings[0]?.id === myId;

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-slate-900/35 backdrop-blur-md p-4">
      <div className="w-full max-w-md max-h-[92dvh] overflow-y-auto rounded-3xl border border-[#E2DFD7] bg-[#FAF9F6]/95 backdrop-blur-md p-6 shadow-2xl text-center space-y-4 text-[#1E293B]">
        <div>
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-50 border border-amber-200 text-amber-700 text-xs font-black uppercase tracking-wider mb-1">
            <Trophy className="w-3.5 h-3.5" />
            Multiplayer Podium
          </div>
          <h2 className="text-2xl sm:text-3xl font-black uppercase tracking-tight">
            {amWinner ? 'Victory!' : 'Race Finished'}
          </h2>
          {amWinner && winnerBonus > 0 && (
            <div className="text-xs font-black text-emerald-600 mt-1">
              +{winnerBonus} Winner Bonus Coins Awarded!
            </div>
          )}
        </div>

        <div className="space-y-2 text-left">
          {rankings.map((r, idx) => (
            <div
              key={r.id}
              className={`flex items-center justify-between px-3.5 py-2.5 rounded-2xl border ${
                r.id === myId
                  ? 'border-blue-400 bg-blue-50/70'
                  : 'border-[#E2DFD7] bg-[#F5F3EE]'
              }`}
            >
              <div className="flex items-center gap-2.5">
                <span
                  className={`px-2 py-0.5 rounded-lg border text-[11px] font-black ${
                    rankColors[idx] || rankColors[3]
                  }`}
                >
                  {rankLabels[idx] || `${idx + 1}TH`}
                </span>
                <div>
                  <div className="font-black text-sm text-[#1E293B]">
                    {r.name} {r.id === myId ? '(You)' : ''}
                  </div>
                  <div className="text-[11px] text-[#64748B] font-semibold">
                    {Math.round(r.state?.zDistance || 0)}m ·{' '}
                    {(r.state?.score || 0).toLocaleString()} pts
                  </div>
                </div>
              </div>

              {r.state?.isCrashed ? (
                <span className="text-[10px] font-bold text-rose-600 uppercase">
                  Crashed
                </span>
              ) : (
                <span className="text-[10px] font-bold text-emerald-600 uppercase">
                  Finished
                </span>
              )}
            </div>
          ))}
        </div>

        <div className="flex gap-2.5 pt-1">
          <button
            onClick={onLeaveToMenu}
            className="px-4 py-3 rounded-xl bg-[#EDEAE2] hover:bg-[#E2DFD7] text-[#1E293B] font-bold text-xs uppercase tracking-wider cursor-pointer"
          >
            Leave Room
          </button>

          {isHost ? (
            <button
              onClick={onPlayRematch}
              className="flex-1 py-3 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 text-white font-black text-sm uppercase tracking-wider shadow-lg shadow-blue-600/25 hover:brightness-105 transition flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              Play Rematch
            </button>
          ) : (
            <div className="flex-1 py-3 rounded-xl bg-[#EDEAE2] text-[#64748B] font-bold text-xs uppercase tracking-wider flex items-center justify-center">
              Waiting for Host Rematch...
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
