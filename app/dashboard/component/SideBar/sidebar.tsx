'use client';
import React, { useState } from 'react';

import { 
  Grid, 
  ClipboardList,
  MessageSquare, 
  Shield, 
  User, 
  Ship,
  Ticket, 
  Edit3, 
  ChevronRight,
  X
} from 'lucide-react';
import Link from 'next/link';

const Sidebar = () => {
  const [showSuggestionPopup, setShowSuggestionPopup] = useState<boolean>(false);
  const [suggestionText, setSuggestionText] = useState<string>('');
  const closeSuggestionPopup = () => {
    setShowSuggestionPopup(false);
    setSuggestionText('');
  };

  const handleSuggestionSubmit = () => {
    // Handle suggestion submission logic here
    console.log('Suggestion submitted:', suggestionText);
    alert('Thank you for your suggestion!');
    closeSuggestionPopup();
  };

  return (
    <>
      {/* Suggestion Popup Modal */}
      {showSuggestionPopup && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black bg-opacity-50">
          <div className="bg-white w-full max-w-lg mx-4 rounded-lg shadow-2xl overflow-hidden">
            {/* Header */}
            <div className="px-6 py-4 flex justify-between items-center border-b border-gray-200">
              <h2 className="text-gray-900 text-lg font-semibold">
                We Value Your Suggestions
              </h2>
              <button 
                onClick={closeSuggestionPopup}
                className="text-gray-400 hover:text-gray-600 transition-colors"
              >
                <X size={24} />
              </button>
            </div>
            
            {/* Content */}
            <div className="p-6">
              <textarea
                value={suggestionText}
                onChange={(e) => setSuggestionText(e.target.value)}
                placeholder="Write your suggestion here..."
                className="w-full h-40 p-4 border border-gray-300 rounded-lg resize-none focus:outline-none focus:border-teal-500 focus:ring-1 focus:ring-teal-500 text-gray-700 placeholder-gray-400"
              />
              
              {/* Submit Button */}
              <button 
                onClick={handleSuggestionSubmit}
                disabled={!suggestionText.trim()}
                className="w-full mt-6 bg-teal-500 hover:bg-teal-600 disabled:bg-gray-300 disabled:cursor-not-allowed text-white font-semibold py-3 px-6 rounded-lg transition-colors"
              >
                Submit
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Normal sidebar view */}
      <div className="w-65 bg-white min-h-screen p-4 flex flex-col font-sans">
        <div className="flex items-center gap-4 mb-6 px-2">
          <div className="w-14 h-14 rounded-full bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center text-white text-2xl font-semibold flex-shrink-0">
            B
          </div>
          <div className="text-xl font-semibold text-gray-900">Buyer</div>
        </div>

        <nav className="flex flex-col gap-1">
          {/* Dashboard - Always accessible */}
          <Link
            href="/dashboard/buyer"
            className="flex items-center gap-3 px-4 py-3.5 rounded-lg bg-indigo-50 text-indigo-600 cursor-pointer group"
          >
            <Grid size={20} strokeWidth={2} />
            <span className="flex-1 text-[15px] font-medium">Dashboard</span>
            <ChevronRight size={18} className="text-gray-400" />
          </Link>

          <Link
            href="/dashboard/requirements"
            className="flex items-center gap-3 px-4 py-3.5 rounded-lg text-gray-600 hover:bg-gray-50 cursor-pointer group"
          >
            <ClipboardList size={20} strokeWidth={2} />
            <span className="flex-1 text-[15px]">Requirements</span>
            <ChevronRight size={18} className="text-gray-400" />
          </Link>

          {/* Messages */}
          <Link
            href="/component/messages"
            className="flex items-center gap-3 px-4 py-3.5 rounded-lg text-gray-600 hover:bg-gray-50 cursor-pointer group"
          >
            <MessageSquare size={20} strokeWidth={2} />
            <span className="flex-1 text-[15px]">Messages</span>
            <ChevronRight size={18} className="text-gray-400" />
          </Link>

          {/* Know Your Seller */}
          <Link
            href="/dashboard/knowyourseller"
            className="flex items-center gap-3 px-4 py-3.5 rounded-lg bg-teal-50 text-teal-600 cursor-pointer hover:bg-teal-100 transition-colors group"
          >
            <Shield size={20} strokeWidth={2} />
            <span className="flex-1 text-[15px] font-medium">Know Your Seller</span>
            <ChevronRight size={18} className="text-gray-400 group-hover:text-teal-600 transition-colors" />
          </Link>

          {/* My Profile */}
          <Link href="/dashboard/profile" className="block">
            <div className="flex items-start gap-3 px-4 pt-3.5 pb-7 rounded-lg text-gray-600 hover:bg-gray-50 cursor-pointer group relative">
              <div className="relative">
                <User size={20} strokeWidth={2} />
                <div className="w-2.5 h-2.5 rounded-full bg-orange-400 absolute -top-0.5 -right-0.5 border-2 border-white"></div>
              </div>
              <span className="flex-1 text-[15px]">My Profile</span>
              <ChevronRight size={18} className="text-gray-400 mt-0.5" />
              <div className="absolute left-12 bottom-2 text-xs font-medium text-orange-500">complete</div>
            </div>
          </Link>

          {/* Ship with MarineMart */}
          <Link href="/component/shipwitheim" className="block">
            <div className="flex items-center gap-3 px-4 py-3.5 rounded-lg text-gray-600 hover:bg-gray-50 cursor-pointer group">
              <Ship size={20} strokeWidth={2} />
              <span className="flex-1 text-[15px]">Ship with MarineMart</span>
              <ChevronRight size={18} className="text-gray-400" />
            </div>
          </Link>

          {/* My Tickets */}
          <Link href="/dashboard/mytickets" className="block">
            <div className="flex items-center gap-3 px-4 py-3.5 rounded-lg text-gray-600 hover:bg-gray-50 cursor-pointer group">
              <Ticket size={20} strokeWidth={2} />
              <span className="flex-1 text-[15px]">My Tickets</span>
              <ChevronRight size={18} className="text-gray-400" />
            </div>
          </Link>

          {/* Any Suggestion - Opens Suggestion Popup */}
          <div
            onClick={() => {
              console.log('Opening suggestion popup');
              setShowSuggestionPopup(true);
            }}
            className="flex items-center gap-3 px-4 py-3.5 rounded-lg text-gray-600 hover:bg-gray-50 cursor-pointer group"
          >
            <Edit3 size={20} strokeWidth={2} />
            <span className="flex-1 text-[15px]">Any Suggestion</span>
            <ChevronRight size={18} className="text-gray-400" />
          </div>
        </nav>

        {/* Help Card */}
        <div className="mt-6">
          <div className="bg-indigo-50 rounded-xl p-4 border border-indigo-100">
            <div className="flex items-start gap-3 mb-3">
              <Ticket className="h-6 w-6 shrink-0 text-indigo-700" />
              <div>
                <div className="text-base font-semibold text-gray-900 mb-0.5">Need Help?</div>
                <div className="text-sm text-gray-600">MarineMart support</div>
              </div>
            </div>
            <Link href="/dashboard/mytickets" className="block w-full rounded-lg bg-teal-500 px-4 py-3 text-center font-semibold text-white hover:bg-teal-600">
              View support tickets
            </Link>
          </div>
        </div>
      </div>
    </>
  );
};

export default Sidebar;
