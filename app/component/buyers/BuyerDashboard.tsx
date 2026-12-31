'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import type { BuyerCatalog } from '../../lib/buyerCatalog';
import type { Deal, DealAction } from '../../api/buyer/deals/route';
import { useDeals } from './useDeals';
import { signOutMarketplace } from '../../lib/marketplaceRole';
import SearchProducts, { type QuoteItem } from './SearchProducts';
import type { LucideIcon } from 'lucide-react';
import {
  Search, Bell, User, Home, Package, Briefcase,
  ChevronDown, LayoutGrid, Activity, CheckCircle, Inbox,
  Plus, Settings, LogOut,
  MapPin, Building2, Edit3, Camera, X, Send
} from 'lucide-react';

// ==========================================
// TYPES & INTERFACES
// ==========================================

type PageType = 'home' | 'search' | 'dealhub' | 'profile';
type DealFilter = 'All' | 'Active' | 'Completed' | 'Inbound';
type DealGroups = Record<DealFilter, Deal[]>;
type SaveDeal = (action: DealAction) => Promise<string>;

function dealStatus(deal: Deal) {
  if (deal.completed) return 'Agreement Reached';
  return deal.offer ? 'Offer Received' : 'Quote Requested';
}

// ==========================================
// CONSTANTS & CONFIG
// ==========================================

const SIZES = {
  icon: {
    sm: 16,
    md: 20,
    lg: 24,
  },
} as const;

// ==========================================
// SUB-COMPONENTS
// ==========================================

interface HeaderProps {
  currentPage: PageType;
  setPage: (page: PageType) => void;
  onSearch: (query: string) => void;
  notificationCount: number;
}

const Header = ({ currentPage, setPage, onSearch, notificationCount }: HeaderProps) => (
  <header className="bg-white border-b border-slate-200 shadow-sm">
    <div className="max-w-7xl mx-auto px-3 sm:px-6 py-4 flex items-center justify-between">
      {/* Logo - Left */}
      <div
        className="flex items-center gap-3 cursor-pointer"
        onClick={() => setPage('home')}
      >
        <div className="w-10 h-10 bg-red-700 text-white rounded-full flex items-center justify-center font-bold text-xl">
          M
        </div>
        <div className="flex items-center gap-3">
          <span className="text-red-700 font-bold text-2xl">MarineMart</span>
          <span className="hidden sm:inline text-slate-300">|</span>
          <span className="hidden sm:inline text-orange-600 font-bold text-xl">DealHub</span>
        </div>
      </div>

      {/* Search - Center */}
      {currentPage !== 'search' && (
        <form className="relative flex-1 max-w-xl mx-8 hidden md:block" onSubmit={event => {
          event.preventDefault();
          onSearch(String(new FormData(event.currentTarget).get('q') || ''));
        }}>
          <input
            type="search"
            name="q"
            aria-label="Search products and services"
            placeholder="Search products and services"
            className="w-full pl-4 pr-12 py-2.5 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-800 transition-all"
          />
          <button aria-label="Search" className="absolute right-0 top-0 bottom-0 px-4 bg-blue-800 text-white rounded-r-lg hover:bg-blue-900 transition-colors">
            <Search size={SIZES.icon.md} />
          </button>
        </form>
      )}

      {/* Actions - Right */}
      <div className="flex items-center gap-4">
        <button aria-label="View negotiations" onClick={() => setPage('dealhub')} className="relative p-2 rounded-full hover:bg-slate-100 transition-colors">
          <Bell size={SIZES.icon.md} className="text-slate-600" />
          {notificationCount > 0 && (
            <span className="absolute top-0 right-0 w-5 h-5 bg-red-500 rounded-full text-xs text-white flex items-center justify-center font-bold border-2 border-white">
              {notificationCount}
            </span>
          )}
        </button>
        <button
          onClick={() => setPage('profile')}
          className={`w-10 h-10 rounded-full flex items-center justify-center transition-all ${
            currentPage === 'profile'
              ? 'bg-blue-100 text-blue-800 ring-2 ring-blue-800'
              : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
          }`}
        >
          <User size={SIZES.icon.md} />
        </button>
      </div>
    </div>
  </header>
);

interface NavigationProps {
  currentPage: PageType;
  setPage: (page: PageType) => void;
}

const Navigation = ({ currentPage, setPage }: NavigationProps) => {
  const navItems: { id: PageType; label: string; icon: LucideIcon }[] = [
    { id: 'home', label: 'Home', icon: Home },
    { id: 'search', label: 'Search Products', icon: Search },
    { id: 'dealhub', label: 'DealHub Negotiations', icon: Briefcase },
    { id: 'profile', label: 'Profile', icon: User },
  ];

  return (
    <nav className="bg-blue-900 text-white shadow-md">
      <div className="max-w-7xl mx-auto sm:px-6 flex items-center justify-around md:justify-start gap-1">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = currentPage === item.id;
          return (
            <button
              key={item.id}
              onClick={() => setPage(item.id)}
              aria-current={isActive ? 'page' : undefined}
              className={`flex flex-col md:flex-row items-center gap-1 md:gap-2 px-1 md:px-5 py-3 text-xs md:text-sm font-medium transition-all ${
                isActive
                  ? 'bg-white text-blue-900 rounded-t-lg mt-1'
                  : 'hover:bg-blue-800 text-blue-50'
              }`}
            >
              <Icon size={SIZES.icon.sm} />
              <span className={item.id === 'dealhub' ? 'hidden sm:inline' : ''}>{item.label}</span>
              {item.id === 'dealhub' && <span className="sm:hidden">DealHub</span>}
            </button>
          );
        })}
      </div>
    </nav>
  );
};

interface HomePageProps {
  setPage: (page: PageType) => void;
  groups: DealGroups;
  onViewDeal: (deal: Deal) => void;
}

const HomePage = ({ setPage, groups, onViewDeal }: HomePageProps) => (
  <div className="max-w-7xl mx-auto px-6 py-8 space-y-8 animate-fade-in">
    {/* Hero Banner */}
    <div className="bg-gradient-to-r from-blue-900 to-blue-800 rounded-2xl p-8 text-white shadow-lg relative overflow-hidden">
      <div className="absolute top-0 right-0 w-64 h-64 bg-white opacity-5 rounded-full -mr-16 -mt-16" />
      <div className="relative z-10 max-w-2xl">
        <h1 className="text-3xl font-bold mb-3">Welcome back, Buyer!</h1>
        <p className="text-blue-100 mb-6 text-lg">
          {groups.Active.length
            ? `You have ${groups.Active.length} active negotiation${groups.Active.length === 1 ? '' : 's'}.`
            : 'Request a quote to start a negotiation with a supplier.'}
        </p>
        <div className="flex flex-wrap gap-4">
          <button
            onClick={() => setPage('dealhub')}
            className="bg-orange-500 hover:bg-orange-600 text-white px-6 py-2.5 rounded-lg font-medium transition-all shadow-md hover:shadow-lg"
          >
            View Negotiations
          </button>
          <button
            onClick={() => setPage('search')}
            className="bg-white/10 hover:bg-white/20 text-white border border-white/30 px-6 py-2.5 rounded-lg font-medium transition-all"
          >
            Browse Products
          </button>
        </div>
      </div>
    </div>

    <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
      {[
        { icon: Briefcase, label: 'Active Deals', value: groups.Active.length, color: 'bg-blue-50 text-blue-700' },
        { icon: CheckCircle, label: 'Completed Deals', value: groups.Completed.length, color: 'bg-green-50 text-green-700' },
        { icon: Inbox, label: 'Inbound Offers', value: groups.Inbound.length, color: 'bg-orange-50 text-orange-700' },
      ].map(stat => (
        <div key={stat.label} className="flex items-center gap-4 bg-white p-6 rounded-xl border border-slate-200 shadow-sm">
          <div className={`p-3 rounded-xl ${stat.color}`}>
            <stat.icon size={SIZES.icon.lg} />
          </div>
          <div>
            <p className="text-slate-500 text-sm font-medium">{stat.label}</p>
            <h3 className="text-2xl font-bold text-slate-800">{stat.value}</h3>
          </div>
        </div>
      ))}
    </div>

    <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
      <div className="p-6 border-b border-slate-100 flex justify-between items-center">
        <h3 className="font-bold text-lg">Recent Activity</h3>
        <button onClick={() => setPage('dealhub')} className="text-blue-700 text-sm font-medium hover:underline">View All</button>
      </div>
      <div className="divide-y divide-slate-100">
        {groups.All.length === 0 && <p className="p-6 text-sm text-slate-500">Nothing available.</p>}
        {groups.All.slice(0, 3).map(deal => (
          <button key={deal.id} onClick={() => onViewDeal(deal)}
            className="w-full text-left p-4 flex items-center gap-4 hover:bg-slate-50">
            <Package size={SIZES.icon.md} className="text-slate-500 shrink-0" />
            <span className="flex-1 truncate font-medium text-slate-800">{deal.product}</span>
            <span className="text-sm text-slate-500">{dealStatus(deal)}</span>
          </button>
        ))}
      </div>
    </div>
  </div>
);

// ==========================================
// DEAL HUB PAGE
// ==========================================

const dealFilters: { id: DealFilter; label: string; icon: LucideIcon }[] = [
  { id: 'All', label: 'All Negotiations', icon: LayoutGrid },
  { id: 'Active', label: 'Active Deals', icon: Activity },
  { id: 'Completed', label: 'Completed Deals', icon: CheckCircle },
  { id: 'Inbound', label: 'Inbound Offers', icon: Inbox },
];

interface DealHubPageProps {
  groups: DealGroups;
  activeFilter: DealFilter;
  onFilter: (filter: DealFilter) => void;
  onViewDeal: (deal: Deal) => void;
  onCreateNew: () => void;
}

const DealHubPage = ({ groups, activeFilter, onFilter, onViewDeal, onCreateNew }: DealHubPageProps) => {
  const filteredDeals = groups[activeFilter];
  const showOffers = activeFilter === 'All' || activeFilter === 'Inbound';
  const cards = showOffers ? filteredDeals.filter(deal => !deal.offer || deal.completed) : filteredDeals;

  return (
    <div className="max-w-7xl mx-auto px-4 py-6 sm:px-6 sm:py-8 animate-fade-in">
      <div className="grid grid-cols-12 gap-6 lg:gap-8">
        <aside className="col-span-12 md:col-span-4 lg:col-span-3">
          <h3 className="font-semibold text-slate-700 mb-3">Quick Filters</h3>
          <div className="grid grid-cols-2 gap-1 md:grid-cols-1">
            {dealFilters.map(({ id, icon: Icon, label }) => (
              <button key={id} onClick={() => onFilter(id)} aria-pressed={activeFilter === id}
                className={`flex items-center gap-2 px-2 sm:px-4 py-3 rounded-lg text-left text-sm sm:text-base transition-all ${
                  activeFilter === id
                    ? 'bg-blue-50 text-blue-900 font-medium border-l-4 border-blue-900'
                    : 'text-slate-600 hover:bg-slate-100'
                }`}>
                <Icon className="shrink-0" size={SIZES.icon.md} />
                <span className="flex-1">{label}</span>
                {groups[id].length > 0 && (
                  <span className="text-xs px-2 py-1 rounded-full font-medium bg-blue-100 text-blue-900">
                    {groups[id].length}
                  </span>
                )}
              </button>
            ))}
          </div>
        </aside>

        <div className="col-span-12 min-w-0 md:col-span-8 lg:col-span-9 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <h2 className="text-2xl font-bold text-slate-800">
              {dealFilters.find(item => item.id === activeFilter)?.label}
            </h2>
            <button onClick={onCreateNew}
              className="bg-blue-900 text-white px-5 py-2.5 rounded-lg flex items-center justify-center gap-2 text-sm font-medium hover:bg-blue-800 transition-all shadow-md hover:shadow-lg">
              <Plus size={SIZES.icon.md} />
              Create New
            </button>
          </div>

          {filteredDeals.length === 0 && (
            <div role="status" className="text-center px-4 py-16 bg-white rounded-xl border border-dashed border-slate-300">
              <div className="mx-auto mb-4 grid h-14 w-14 place-items-center rounded-full bg-blue-50 text-blue-800">
                <Inbox size={28} />
              </div>
              <h3 className="text-lg font-semibold text-slate-800">Nothing available.</h3>
              {groups.All.length === 0 ? (
                <p className="mt-1 text-sm text-slate-500">New negotiations and offers will appear here.</p>
              ) : (
                <button onClick={() => onFilter('All')} className="mt-2 text-sm font-medium text-blue-800 hover:underline">
                  View all negotiations
                </button>
              )}
            </div>
          )}

          {cards.length > 0 && (
            <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-6">
              {cards.map(deal => (
                <button key={deal.id} onClick={() => onViewDeal(deal)}
                  className={`text-left bg-white border border-slate-200 border-t-4 rounded-xl p-5 shadow-sm hover:shadow-lg transition-all group overflow-hidden ${
                    deal.completed ? 'border-t-green-500' : 'border-t-blue-500'
                  }`}>
                  <div className="flex justify-between items-center gap-2 mb-4">
                    <span className="font-semibold text-lg text-slate-800 group-hover:text-blue-700 truncate">
                      {deal.product}
                    </span>
                    <ChevronDown size={16} className="text-slate-400 -rotate-90 group-hover:translate-x-1 shrink-0" />
                  </div>
                  <div className="space-y-3 mb-4 text-sm text-slate-500">
                    <div className="flex justify-between gap-2">
                      Current Offer
                      <span className="font-semibold text-slate-800 break-all">{deal.offer || 'Pending'}</span>
                    </div>
                    <div className="flex justify-between gap-2">
                      Your Target
                      <span className="font-medium text-slate-700 break-all">{deal.target ? `₹${deal.target}/unit` : 'Unspecified'}</span>
                    </div>
                  </div>
                  <div className="flex gap-2 items-center justify-between pt-4 border-t border-slate-100">
                    <span className={`px-3 py-1.5 rounded-full text-xs font-medium shrink-0 ${
                      deal.completed ? 'bg-green-100 text-green-700' : 'bg-blue-100 text-blue-700'
                    }`}>
                      {dealStatus(deal)}
                    </span>
                    <span className="text-xs text-slate-500 truncate">{deal.supplier}</span>
                  </div>
                </button>
              ))}
            </div>
          )}

          {showOffers && groups.Inbound.length > 0 && (
            <section>
              {activeFilter === 'All' && <h3 className="text-lg font-bold text-slate-800 mb-4">Recent Offers</h3>}
              <div className="bg-white border border-slate-200 rounded-xl overflow-x-auto shadow-sm">
                <table className="w-full text-sm">
                  <thead className="bg-slate-50 border-b border-slate-200">
                    <tr>
                      <th className="p-4 text-left font-semibold text-slate-700">Product</th>
                      <th className="p-4 text-left font-semibold text-slate-700">Supplier</th>
                      <th className="p-4 text-right font-semibold text-slate-700">Amount</th>
                      <th className="p-4 text-center font-semibold text-slate-700">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {groups.Inbound.map(deal => (
                      <tr key={deal.id} className="hover:bg-slate-50">
                        <td className="p-4 font-medium text-slate-800">{deal.product}</td>
                        <td className="p-4 text-slate-700">{deal.supplier}</td>
                        <td className="p-4 text-right font-bold text-slate-800">{deal.offer}</td>
                        <td className="p-4 text-center">
                          <button onClick={() => onViewDeal(deal)} className="text-blue-700 font-medium hover:underline">View</button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          )}
        </div>
      </div>
    </div>
  );
};

// ==========================================
// PROFILE PAGE - SYMMETRIC LAYOUT
// ==========================================

const ProfilePage = () => (
  <div className="max-w-4xl mx-auto px-6 py-8 animate-fade-in">
    {/* Profile Header */}
    <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden mb-6">
      <div className="h-32 bg-gradient-to-r from-blue-900 to-blue-800" />
      <div className="px-8 pb-8">
        <div className="relative flex justify-between items-end -mt-12 mb-6">
          <div className="relative">
            <div className="w-24 h-24 bg-white p-1 rounded-full shadow-lg">
              <div className="w-full h-full bg-slate-200 rounded-full flex items-center justify-center text-slate-400">
                <User size={40} />
              </div>
            </div>
            <button className="absolute bottom-0 right-0 bg-blue-900 text-white p-2 rounded-full border-2 border-white hover:bg-blue-800 transition-colors">
              <Camera size={14} />
            </button>
          </div>
          <button className="flex items-center gap-2 px-4 py-2 border border-slate-300 rounded-lg hover:bg-slate-50 text-sm font-medium mb-2 transition-colors">
            <Edit3 size={16} />
            <span>Edit Profile</span>
          </button>
        </div>

        <div>
          <h1 className="text-2xl font-bold text-slate-900">Apex Manufacturing Pvt. Ltd.</h1>
          <p className="text-slate-500 flex items-center gap-2 mt-2">
            <MapPin size={16} />
            <span>Mumbai, Maharashtra, India • Buyer Account</span>
          </p>
        </div>
      </div>
    </div>

    {/* Profile Content - Symmetric Grid */}
    <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
      <div className="md:col-span-2 space-y-6">
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-6">
          <h3 className="font-bold text-lg mb-6 flex items-center gap-2">
            <Building2 size={20} className="text-blue-800" />
            <span>Company Details</span>
          </h3>
          <div className="grid grid-cols-2 gap-x-8 gap-y-6">
            {[
              { label: 'GST Number', value: '27AAPFU0939F1ZV' },
              { label: 'Business Type', value: 'Manufacturer & Trader' },
              { label: 'Year Established', value: '2015' },
              { label: 'Number of Employees', value: '50 - 100' },
            ].map((item, idx) => (
              <div key={idx}>
                <label className="text-xs font-semibold text-slate-500 uppercase tracking-wide">{item.label}</label>
                <p className="text-slate-800 font-medium mt-1.5">{item.value}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="space-y-6">
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-6">
          <h3 className="font-bold text-lg mb-4">Account Settings</h3>
          <ul className="space-y-1">
            {[
              { icon: User, label: 'Personal Info', color: 'text-slate-700' },
              { icon: Bell, label: 'Notifications', color: 'text-slate-700' },
              { icon: Settings, label: 'Security', color: 'text-slate-700' },
              { icon: LogOut, label: 'Log Out', color: 'text-red-600', divider: true },
            ].map((item, idx) => (
              <li
                key={idx}
                className={`flex items-center gap-3 p-3 rounded-lg cursor-pointer hover:bg-slate-50 transition-colors ${item.color} ${item.divider ? 'mt-4 border-t border-slate-100 pt-4' : ''}`}
              >
                  {item.label === 'Log Out' ? (
                    <button type="button" className="flex w-full items-center gap-3" onClick={signOutMarketplace}>
                      <item.icon size={18} /> {item.label}
                    </button>
                  ) : <><item.icon size={18} /><span>{item.label}</span></>}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  </div>
);

// ==========================================
// MODALS - SYMMETRIC DESIGN
// ==========================================

interface NegotiationModalProps {
  deal: Deal;
  onClose: () => void;
  save: SaveDeal;
  saving: boolean;
}

const NegotiationModal = ({ deal, onClose, save, saving }: NegotiationModalProps) => {
  const [input, setInput] = useState('');
  const [error, setError] = useState('');

  async function sendMessage(event: React.FormEvent) {
    event.preventDefault();
    if (saving || !input.trim()) return;
    const message = await save({ action: 'message', id: deal.id, text: input });
    setError(message);
    if (!message) setInput('');
  }

  async function accept() {
    if (saving || !deal.offer) return;
    const message = await save({ action: 'accept', id: deal.id, offer: deal.offer });
    setError(message);
    if (!message) onClose();
  }

  return (
    <div className="fixed inset-0 bg-black/50 z-[60] flex items-center justify-center p-4 backdrop-blur-sm animate-fade-in">
      <div role="dialog" aria-label="Negotiation" className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl overflow-y-auto max-h-[90vh] break-words">
        <div className="p-5 border-b border-slate-200 flex justify-between items-start bg-slate-50">
          <div className="min-w-0">
            <h3 className="font-bold text-lg text-slate-800">{deal.product}</h3>
            <p className="text-sm text-slate-600">{dealStatus(deal)}{deal.supplier && ` · ${deal.supplier}`}</p>
            <p className="text-sm text-slate-600">Quantity {deal.quantity}{deal.target && ` · Target ₹${deal.target}/unit`}</p>
          </div>
          <button onClick={onClose} aria-label="Close" className="p-2 hover:bg-slate-200 rounded-full transition-colors">
            <X size={20} />
          </button>
        </div>
        <div className="p-5 space-y-4">
          {deal.messages.length === 0 && <p className="text-center text-sm text-slate-500">No messages yet.</p>}
          {deal.messages.map((msg, idx) => (
            <div key={idx} className={`flex ${msg.sender === 'buyer' ? 'justify-end' : 'justify-start'}`}>
              <div className={`max-w-[80%] p-4 rounded-2xl text-sm ${
                msg.sender === 'buyer'
                  ? 'bg-blue-900 text-white rounded-br-none'
                  : 'bg-slate-100 text-slate-800 rounded-bl-none'
              }`}>
                <p>{msg.text}</p>
                <time className="text-xs opacity-80" dateTime={msg.time}>{new Date(msg.time).toLocaleString()}</time>
              </div>
            </div>
          ))}
        </div>
        <div className="p-5 border-t border-slate-200 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm">Current Offer <strong>{deal.offer || 'Pending'}</strong></p>
            {deal.offer && !deal.completed && (
              <button onClick={accept} disabled={saving}
                className="bg-green-700 text-white px-5 py-2 rounded-lg text-sm font-medium hover:bg-green-800">
                Accept Deal
              </button>
            )}
          </div>
          {!deal.completed && (
            <form onSubmit={sendMessage} className="flex gap-3">
              <input
                type="text" aria-label="Message" maxLength={2000} disabled={saving}
                value={input}
                onChange={event => setInput(event.target.value)}
                placeholder="Type a message..."
                className="min-w-0 flex-1 border border-slate-300 rounded-full px-5 py-2.5 text-sm focus:outline-none focus:border-blue-800"
              />
              <button aria-label="Send" disabled={saving || !input.trim()}
                className="bg-blue-900 text-white p-2.5 rounded-full hover:bg-blue-800 disabled:opacity-50">
                <Send size={18} />
              </button>
            </form>
          )}
          {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
        </div>
      </div>
    </div>
  );
};

interface QuoteModalProps {
  product: QuoteItem | null;
  onClose: () => void;
  save: SaveDeal;
  saving: boolean;
  onCreated: () => void;
}

const QuoteModal = ({ product, onClose, save, saving, onCreated }: QuoteModalProps) => {
  const [error, setError] = useState('');
  const [productName, setProductName] = useState(product?.name || '');
  const [supplier, setSupplier] = useState('');
  const [quantity, setQuantity] = useState(1);
  const [targetPrice, setTargetPrice] = useState('');

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    if (saving) return;
    const message = await save({ action: 'create', product: productName, supplier, quantity, target: targetPrice });
    if (message) {
      setError(message);
      return;
    }
    onClose();
    onCreated();
  }

  return (
    <div className="fixed inset-0 bg-black/50 z-[60] flex items-center justify-center p-4 backdrop-blur-sm animate-fade-in">
      <div role="dialog" aria-label="Request quote" className="bg-white rounded-2xl shadow-2xl w-full max-w-md max-h-full overflow-y-auto break-words p-6 animate-slide-up">
        {/* Header */}
        <div className="flex justify-between items-center mb-6">
          <h3 className="font-bold text-xl">{product ? 'Request Quote' : 'Create New Deal'}</h3>
          <button onClick={onClose} disabled={saving} aria-label="Close" className="p-2 hover:bg-slate-100 rounded-full transition-colors">
            <X size={20} />
          </button>
        </div>

        {product && (
          <div className="mb-6 p-4 bg-slate-50 rounded-xl border border-slate-200">
            <p className="font-semibold text-slate-800">{product.name}</p>
            <p className="text-sm text-slate-500 mt-1">{product.category}</p>
          </div>
        )}

        <form className="space-y-5" onSubmit={handleSubmit}>
          {!product && (
            <>
              <div>
                <label htmlFor="quote-product" className="block text-sm font-medium text-slate-700 mb-1.5">Product Name</label>
                <input
                  type="text"
                  id="quote-product" required maxLength={250}
                  value={productName}
                  onChange={(e) => setProductName(e.target.value)}
                  className="w-full border border-slate-300 rounded-lg px-4 py-2.5 focus:ring-2 focus:ring-blue-800 outline-none transition-all"
                  placeholder="Enter product name"
                />
              </div>
              <div>
                <label htmlFor="quote-supplier" className="block text-sm font-medium text-slate-700 mb-1.5">Supplier</label>
                <input
                  type="text"
                  id="quote-supplier" maxLength={160}
                  value={supplier}
                  onChange={(e) => setSupplier(e.target.value)}
                  className="w-full border border-slate-300 rounded-lg px-4 py-2.5 focus:ring-2 focus:ring-blue-800 outline-none transition-all"
                  placeholder="Enter supplier name"
                />
              </div>
            </>
          )}
          <div>
            <label htmlFor="quote-quantity" className="block text-sm font-medium text-slate-700 mb-1.5">Quantity Required</label>
            <input
              type="number"
              id="quote-quantity" required min={1}
              value={quantity}
              onChange={(e) => setQuantity(Number(e.target.value))}
              className="w-full border border-slate-300 rounded-lg px-4 py-2.5 focus:ring-2 focus:ring-blue-800 outline-none transition-all"
            />
          </div>
          <div>
            <label htmlFor="quote-target" className="block text-sm font-medium text-slate-700 mb-1.5">Target Price (per unit)</label>
            <div className="relative">
              <span className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500 font-medium">₹</span>
              <input
                type="number"
                id="quote-target" min={0} step="0.01"
                value={targetPrice}
                onChange={(e) => setTargetPrice(e.target.value)}
                className="w-full border border-slate-300 rounded-lg pl-8 pr-4 py-2.5 focus:ring-2 focus:ring-blue-800 outline-none transition-all"
                placeholder="Enter your budget"
              />
            </div>
          </div>
          {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
          <button type="submit" disabled={saving || !productName.trim()}
            className="w-full bg-blue-900 text-white py-3 rounded-lg font-medium hover:bg-blue-800 disabled:opacity-50 transition-colors shadow-lg mt-2"
          >
            {saving ? 'Saving…' : product ? 'Send Request' : 'Create Deal'}
          </button>
        </form>
      </div>
    </div>
  );
};

// ==========================================
// MAIN APP COMPONENT
// ==========================================

export default function BuyerDashboard({ catalog, initialQuery, initialCategory }: {
  catalog: BuyerCatalog;
  initialQuery?: string;
  initialCategory?: string;
}) {
  const router = useRouter();
  const [currentPage, setCurrentPage] = useState<PageType>(
    initialQuery !== undefined || initialCategory !== undefined ? 'search' : 'home'
  );
  const [filters, setFilters] = useState({ query: initialQuery ?? '', categoryId: initialCategory ?? '' });
  const [activeFilter, setActiveFilter] = useState<DealFilter>('All');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [quoteProduct, setQuoteProduct] = useState<QuoteItem | null>(null);
  const [isCreatingNew, setIsCreatingNew] = useState(false);
  const { deals, loadError, saving, save } = useDeals(
    currentPage === 'home' || currentPage === 'dealhub' ? currentPage : null
  );
  const all = deals ?? [];
  const active = all.filter(deal => !deal.completed);
  const groups: DealGroups = {
    All: all,
    Active: active,
    Completed: all.filter(deal => deal.completed),
    Inbound: active.filter(deal => deal.offer),
  };
  const selectedDeal = all.find(deal => deal.id === selectedId);

  function viewDeal(deal: Deal) {
    setSelectedId(deal.id);
  }

  function setPage(page: PageType) {
    if (page === 'dealhub') setActiveFilter('All');
    setCurrentPage(page);
    window.scrollTo(0, 0);
    if (page === 'search') router.refresh();
  }

  useEffect(() => {
    if (currentPage !== 'search') return;
    const refresh = () => router.refresh();
    const channel = typeof BroadcastChannel !== 'undefined' ? new BroadcastChannel('maritime-categories') : null;
    if (channel) channel.onmessage = refresh;
    window.addEventListener('focus', refresh);
    return () => {
      channel?.close();
      window.removeEventListener('focus', refresh);
    };
  }, [currentPage, router]);

  function renderContent() {
    if (currentPage === 'search') {
      return <SearchProducts catalog={catalog} filters={filters} onChange={setFilters} onGetQuote={setQuoteProduct} />;
    }
    if (currentPage === 'profile') return <ProfilePage />;
    if (!deals && !loadError) {
      return <p role="status" className="p-8 text-center text-slate-600">Loading negotiations…</p>;
    }
    return (
      <>
        {loadError && (
          <p role="alert" className="mx-auto max-w-7xl px-6 pt-6 text-red-700">
            Could not refresh negotiations. Retrying automatically.
          </p>
        )}
        {(!loadError || all.length > 0) && (currentPage === 'home' ? (
          <HomePage setPage={setPage} groups={groups} onViewDeal={viewDeal} />
        ) : (
          <DealHubPage
            groups={groups}
            activeFilter={activeFilter}
            onFilter={setActiveFilter}
            onViewDeal={viewDeal}
            onCreateNew={() => setIsCreatingNew(true)}
          />
        ))}
      </>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 font-sans text-slate-800">
      <div className="sticky top-0 z-50">
        <Header
          currentPage={currentPage}
          setPage={setPage}
          onSearch={query => {
            setFilters({ query, categoryId: '' });
            setPage('search');
          }}
          notificationCount={groups.Inbound.length}
        />
        <Navigation currentPage={currentPage} setPage={setPage} />
      </div>

      <main className="w-full pb-12">
        {renderContent()}
      </main>

      {selectedDeal && (
        <NegotiationModal
          deal={selectedDeal}
          onClose={() => setSelectedId(null)}
          save={save}
          saving={saving}
        />
      )}

      {(quoteProduct || isCreatingNew) && (
        <QuoteModal
          product={quoteProduct}
          onClose={() => {
            setQuoteProduct(null);
            setIsCreatingNew(false);
          }}
          save={save}
          saving={saving}
          onCreated={() => setPage('dealhub')}
        />
      )}
    </div>
  );
}
