'use client';

import React, { useState } from 'react';
import { Building2, CheckCircle2, X } from 'lucide-react';
import { Room } from '@/lib/types';

export default function RoomManageModal({
  isOpen,
  room,
  existingIds,
  onClose,
  onSave
}: {
  isOpen: boolean;
  room?: Room | null;
  existingIds: string[];
  onClose: () => void;
  onSave: (room: Room, isNew: boolean) => void;
}) {
  const isNew = !room;

  const defaultId = () => {
    let max = 0;
    for (const id of existingIds) {
      const m = id.match(/\d+$/);
      if (m) {
        const n = Number(m[0]);
        if (n > max) max = n;
      }
    }
    return `R${String(max + 1).padStart(3, '0')}`;
  };

  const [roomId, setRoomId] = useState(room?.roomId || defaultId());
  const [roomName, setRoomName] = useState(room?.roomName || '');
  const [purpose, setPurpose] = useState(room?.purpose || 'General Course Classes');
  const [capacity, setCapacity] = useState<number>(room?.capacity ?? 60);
  const [roomType, setRoomType] = useState(room?.roomType || 'AC Lecture Hall');
  const [status, setStatus] = useState(room?.status || 'Active');
  const [remarks, setRemarks] = useState(room?.remarks || 'Equipped with Projector & Sound System');

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!roomName.trim()) return;

    const savedRoom: Room = {
      roomId: roomId.trim(),
      roomName: roomName.trim(),
      purpose: purpose.trim(),
      capacity: Number(capacity) || 60,
      roomType: roomType.trim(),
      availability: 'Mon-Sun',
      status,
      remarks: remarks.trim()
    };

    onSave(savedRoom, isNew);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4 animate-in fade-in duration-200">
      <div className="bg-white rounded-2xl shadow-2xl max-w-lg w-full border border-slate-200 overflow-hidden">
        {/* Header */}
        <div className="bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 text-white p-5 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="p-2 bg-indigo-500/20 rounded-xl border border-indigo-400/30">
              <Building2 className="w-5 h-5 text-indigo-300" />
            </div>
            <div>
              <h3 className="font-bold text-base">{isNew ? 'Add New Classroom' : `Edit Classroom (${roomId})`}</h3>
              <p className="text-xs text-slate-300">Configure room capacity, type, and operational status</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-white/10 text-slate-300 hover:text-white transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div className="grid grid-cols-2 gap-3.5">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Room ID</label>
              <input
                type="text"
                required
                disabled={!isNew}
                value={roomId}
                onChange={e => setRoomId(e.target.value)}
                className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs font-mono disabled:bg-slate-100"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Status</label>
              <select
                value={status}
                onChange={e => setStatus(e.target.value)}
                className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs font-medium"
              >
                <option value="Active">Active</option>
                <option value="Maintenance">Maintenance</option>
                <option value="Reserved">Reserved</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Room Name</label>
            <input
              type="text"
              required
              value={roomName}
              onChange={e => setRoomName(e.target.value)}
              placeholder="e.g. Room 106 (Multimedia Hall)"
              className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs font-medium"
            />
          </div>

          <div className="grid grid-cols-2 gap-3.5">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Capacity (Seats)</label>
              <input
                type="number"
                min={10}
                max={500}
                value={capacity}
                onChange={e => setCapacity(Number(e.target.value))}
                className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs font-medium"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Room Type</label>
              <select
                value={roomType}
                onChange={e => setRoomType(e.target.value)}
                className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs font-medium"
              >
                <option value="AC Lecture Hall">AC Lecture Hall</option>
                <option value="Standard Classroom">Standard Classroom</option>
                <option value="Digital Lab">Digital Lab</option>
                <option value="Conference Room">Conference Room</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Purpose / Dedicated Course</label>
            <input
              type="text"
              value={purpose}
              onChange={e => setPurpose(e.target.value)}
              placeholder="e.g. BCS Regular & Model Tests"
              className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs font-medium"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Remarks</label>
            <input
              type="text"
              value={remarks}
              onChange={e => setRemarks(e.target.value)}
              placeholder="e.g. Sound system, 2 AC units installed"
              className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs font-medium"
            />
          </div>

          {/* Footer Actions */}
          <div className="pt-3 border-t border-slate-200 flex items-center justify-end gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl border border-slate-200 text-slate-700 hover:bg-slate-50 font-semibold text-xs transition"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-xs shadow-xs transition hover:shadow-sm flex items-center gap-1.5"
            >
              <CheckCircle2 className="w-4 h-4" /> {isNew ? 'Create Classroom' : 'Save Changes'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
