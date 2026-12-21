// components/GSTVerificationForm.tsx
'use client';

import { defaultCountries } from 'react-international-phone';
import { marineCategories } from '../../component/Home/marineCategories';
import React, { useState, useRef } from 'react';
import { 
  Check, 
  TrendingUp, 
  Users, 
  Info, 
  Camera, 
  Edit2, 
  FileText, 
  AlertCircle, 
  X, 
  ChevronRight, 
  ArrowRight, 
  MessageSquare, 
  TrendingUp as TrendingIcon, 
  Clock, 
  ChevronLeft, 
  Plus,
  Shield,
  MessageCircle,
  Bell,
  Mail
} from 'lucide-react';

interface Product {
  id: string;
  name: string;
  hasPhoto: boolean;
  photoUrl?: string;
  description?: string;
  price?: string;
}

interface Message {
  id: string;
  sender: string;
  company: string;
  location: string;
  message: string;
  date: string;
  type: 'incoming' | 'enquiry';
}

interface Service {
  id: string;
  name: string;
  icon: React.ReactNode;
  status: 'enabled' | 'disabled';
  details?: string;
}

interface GSTVerificationFormProps {
  onComplete?: () => void;
}

const businessTypes = [
  'Manufacturer / OEM',
  'Ship Chandler / Supplier',
  'Distributor / Authorised Dealer',
  'Repair Yard / Dry Dock',
  'Service Provider (survey, inspection, technical)',
  'Agent (ship, port, crewing)',
  'Trader / Broker (ship brokers, bunker traders)',
  'Shipping / Logistics Company',
  'Consultant (legal, insurance, class)',
  'Training Institute',
  'Other',
];

// Generate unique IDs for products to ensure independent file inputs
const generateProductId = () => `product-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;

export default function Page() {
  return <GSTVerificationForm />;
}

function GSTVerificationForm({ onComplete }: GSTVerificationFormProps) {
  const [currentStep, setCurrentStep] = useState<'basic' | 'profile' | 'photos' | 'requirements' | 'dashboard'>('basic');
  const activeStep = currentStep === 'basic' ? 0 : currentStep === 'profile' ? 1 : 2;
  const [businessType, setBusinessType] = useState('');
  const [category, setCategory] = useState('');
  const [certs, setCerts] = useState<string[]>([]);
  const ports = ['Mumbai', 'Chennai', 'Kochi', 'Kolkata', 'Visakhapatnam', 'Mundra', 'Kandla', 'Singapore', 'Dubai', 'Rotterdam', 'Shanghai', 'London', 'Hamburg', 'Hong Kong', 'New York', 'Sydney'];
  const options = (items: string[]) => items.map(item => <option key={item}>{item}</option>);

  const [photoError, setPhotoError] = useState<string | null>(null);
  
  const fileInputRefs = useRef<{ [key: string]: HTMLInputElement | null }>({});

  // Initialize products with unique IDs immediately
  const [products, setProducts] = useState<Product[]>(() => [
    { id: generateProductId(), name: '', hasPhoto: false, photoUrl: '', description: '', price: '' },
    { id: generateProductId(), name: '', hasPhoto: false, photoUrl: '', description: '', price: '' },
    { id: generateProductId(), name: '', hasPhoto: false, photoUrl: '', description: '', price: '' },
  ]);

  const [messages] = useState<Message[]>([
    {
      id: '1',
      sender: 'Rajiv Harlalka',
      company: 'Nextgen Business Support Services Private Limited',
      location: 'Kolkata',
      message: 'Call attempted - incoming',
      date: '12th Feb',
      type: 'incoming'
    },
    {
      id: '2',
      sender: 'Hemant Mewada',
      company: 'Bhavyansh Trading, Dewas',
      location: 'Dewas',
      message: 'Hi Ritik, Caplers Solutions Indore has received your Enquiry',
      date: '12th Feb',
      type: 'enquiry'
    },
    {
      id: '3',
      sender: 'ANAND Jonwal',
      company: 'Bizzestabh Solution, Indore',
      location: 'Indore',
      message: 'Hi Ritik, Bizzestabh Solution, Indore has received your Enquiry',
      date: '12th Feb',
      type: 'enquiry'
    }
  ]);

  const [services] = useState<Service[]>([
    {
      id: '1',
      name: 'Preferred Number',
      details: '+91-8045734240,7092',
      icon: <Shield className="w-4 h-4 text-blue-600" />,
      status: 'enabled'
    },
    {
      id: '2',
      name: 'Click to SMS',
      icon: <MessageCircle className="w-4 h-4 text-blue-500" />,
      status: 'enabled'
    },
    {
      id: '3',
      name: 'Tender Alerts',
      icon: <Bell className="w-4 h-4 text-orange-500" />,
      status: 'disabled'
    },
    {
      id: '4',
      name: 'BuyLeads Alert',
      icon: <TrendingIcon className="w-4 h-4 text-green-600" />,
      status: 'enabled'
    },
    {
      id: '5',
      name: 'Enquiry Alert on SMS',
      icon: <Mail className="w-4 h-4 text-green-500" />,
      status: 'disabled'
    }
  ]);

  const [editingDescription, setEditingDescription] = useState<string | null>(null);
  const [tempDescription, setTempDescription] = useState('');
  const [editingName, setEditingName] = useState<string | null>(null);
  const [tempName, setTempName] = useState('');

  // Requirements page state
  const [requirementInput, setRequirementInput] = useState('');
  const [isSubmittingRequirement, setIsSubmittingRequirement] = useState(false);
  const [showSuccess, setShowSuccess] = useState(false);

  // Calculate missing items
  const missingPhotoCount = products.filter(p => !p.hasPhoto).length;
  const missingNameCount = products.filter(p => !p.name.trim()).length;
  const missingPriceCount = products.filter(p => !p.price?.trim()).length;
  const totalMissing = missingPhotoCount + missingNameCount;

  // Product Photo Handlers - Each product has unique ID for independent upload
  const handleFileSelect = (productId: string, event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    setPhotoError(null);
    
    if (!file) return;

    if (!['image/jpeg','image/png'].includes(file.type)) {
      setPhotoError('Please select an image file');
      event.target.value = '';
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setPhotoError('File size should be less than 5MB');
      event.target.value = '';
      return;
    }

    const reader = new FileReader();
    reader.onload = (e) => {
      const photoUrl = e.target?.result as string;
      setProducts(prev => prev.map(p => 
        p.id === productId 
          ? { ...p, hasPhoto: true, photoUrl } 
          : p
      ));
    };
    reader.onerror = () => {
      setPhotoError('Error reading file');
    };
    reader.readAsDataURL(file);
    
    event.target.value = '';
  };

  const triggerFileInput = (productId: string) => {
    fileInputRefs.current[productId]?.click();
  };

  const removePhoto = (productId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setProducts(prev => prev.map(p => 
      p.id === productId 
        ? { ...p, hasPhoto: false, photoUrl: undefined } 
        : p
    ));
    if (fileInputRefs.current[productId]) {
      fileInputRefs.current[productId]!.value = '';
    }
  };

  // Description Handlers
  const startEditingDescription = (product: Product) => {
    setEditingDescription(product.id);
    setTempDescription(product.description || '');
  };

  const saveDescription = (productId: string) => {
    if (!tempDescription.trim()) {
      setPhotoError('Description cannot be empty');
      return;
    }
    
    if (tempDescription.trim().length < 10) {
      setPhotoError('Description must be at least 10 characters long');
      return;
    }
    
    setProducts(prev => prev.map(p => 
      p.id === productId 
        ? { ...p, description: tempDescription.trim() } 
        : p
    ));
    setEditingDescription(null);
    setTempDescription('');
    setPhotoError(null);
  };

  const cancelEditingDescription = () => {
    setEditingDescription(null);
    setTempDescription('');
    setPhotoError(null);
  };

  // Name Edit Handlers
  const startEditingName = (product: Product) => {
    setEditingName(product.id);
    setTempName(product.name);
  };

  const saveName = (productId: string) => {
    if (!tempName.trim()) {
      setPhotoError('Product name cannot be empty');
      return;
    }
    
    setProducts(prev => prev.map(p => 
      p.id === productId 
        ? { ...p, name: tempName.trim() } 
        : p
    ));
    setEditingName(null);
    setTempName('');
    setPhotoError(null);
  };

  const cancelEditingName = () => {
    setEditingName(null);
    setTempName('');
    setPhotoError(null);
  };

  const handleComplete = () => {
    if (missingPhotoCount === 0 && missingNameCount === 0) {
      onComplete?.();
      setCurrentStep('dashboard');
    }
  };

  // Requirement submission handler - Goes directly to dashboard
  const handleRequirementSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!requirementInput.trim()) return;
    
    setIsSubmittingRequirement(true);
    setTimeout(() => {
      setIsSubmittingRequirement(false);
      setShowSuccess(true);
      setRequirementInput('');
      onComplete?.();
      setCurrentStep('dashboard');
    }, 1000);
  };

  const renderProductCard = (product: Product) => (
    <div key={product.id} className="relative group">
      <div className={`border-2 rounded-xl p-4 transition-all ${
        !product.hasPhoto || !product.description 
          ? 'border-orange-200 bg-orange-50/30' 
          : 'border-green-200 bg-white hover:border-green-300 hover:shadow-md'
      }`}>
        
        <input
          type="file"
          ref={(el) => { fileInputRefs.current[product.id] = el; }}
          onChange={(e) => handleFileSelect(product.id, e)}
          accept="image/jpeg,image/png"
          className="hidden"
          aria-label={`Upload photo for ${product.name || 'product'}`}
          id={`file-input-${product.id}`}
        />

        <div 
          onClick={() => !product.hasPhoto && triggerFileInput(product.id)}
          className={`aspect-square flex items-center justify-center mb-3 bg-white rounded-xl border-2 ${
            product.hasPhoto 
              ? 'border-green-200' 
              : 'border-dashed border-gray-300 hover:border-blue-400 cursor-pointer'
          } overflow-hidden transition-colors`}
        >
          {product.hasPhoto && product.photoUrl ? (
            <div className="relative w-full h-full">
              <img 
                src={product.photoUrl} 
                alt={product.name || 'Product'} 
                className="w-full h-full object-contain p-2"
              />
              <button
                onClick={(e) => removePhoto(product.id, e)}
                className="absolute top-1 right-1 p-1.5 bg-red-500 text-white rounded-full opacity-0 group-hover:opacity-100 transition-opacity hover:bg-red-600"
                aria-label="Remove photo"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center gap-2 p-4 text-center">
              <Camera className="w-10 h-10 text-gray-400" />
              <span className="text-sm font-medium text-gray-600">Click to add photo</span>
              <span className="text-xs text-gray-400">JPG, PNG up to 5MB</span>
            </div>
          )}
        </div>

        {editingName === product.id ? (
          <div className="mb-3 space-y-2">
            <input
              type="text"
              value={tempName}
              onChange={(e) => setTempName(e.target.value)}
              className="w-full text-sm p-2 border border-gray-300 rounded-lg focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
              placeholder="Product / service name"
              autoFocus
            />
            <div className="flex gap-2">
              <button
                onClick={() => saveName(product.id)}
                className="flex-1 bg-blue-600 text-white text-xs py-1.5 rounded-lg hover:bg-blue-700 transition-colors"
              >
                Save
              </button>
              <button
                onClick={cancelEditingName}
                className="flex-1 bg-gray-200 text-gray-700 text-xs py-1.5 rounded-lg hover:bg-gray-300 transition-colors"
              >
                Cancel
              </button>
            </div>
          </div>
        ) : (
          <div className="flex items-center justify-between gap-2 mb-3">
            <p className="text-sm font-medium text-gray-900 truncate flex-1" title={product.name}>
              {product.name || 'Product / service name'}
            </p>
            <button 
              onClick={() => startEditingName(product)}
              className="p-1.5 text-gray-400 hover:text-gray-600 rounded-full hover:bg-gray-100 transition-colors"
              aria-label="Edit product name"
            >
              <Edit2 className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        <div className="border-t pt-3">
          {editingDescription === product.id ? (
            <div className="space-y-2">
              <textarea
                value={tempDescription}
                onChange={(e) => setTempDescription(e.target.value)}
                placeholder="Describe your product or service (minimum 10 characters)"
                className="w-full text-sm p-2 border border-gray-300 rounded-lg focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 resize-none"
                rows={3}
                autoFocus
              />
              <div className="flex gap-2">
                <button
                  onClick={() => saveDescription(product.id)}
                  className="flex-1 bg-blue-600 text-white text-xs py-1.5 rounded-lg hover:bg-blue-700 transition-colors"
                >
                  Save
                </button>
                <button
                  onClick={cancelEditingDescription}
                  className="flex-1 bg-gray-200 text-gray-700 text-xs py-1.5 rounded-lg hover:bg-gray-300 transition-colors"
                >
                  Cancel
                </button>
              </div>
            </div>
          ) : product.description ? (
            <div className="flex items-start gap-2">
              <FileText className="w-4 h-4 text-green-600 mt-0.5 flex-shrink-0" />
              <p className="text-xs text-gray-600 line-clamp-2 flex-1">{product.description}</p>
              <button 
                onClick={() => startEditingDescription(product)}
                className="p-1.5 text-gray-400 hover:text-gray-600 rounded-full hover:bg-gray-100 transition-colors flex-shrink-0"
                aria-label="Edit description"
              >
                <Edit2 className="w-3.5 h-3.5" />
              </button>
            </div>
          ) : (
            <button
              onClick={() => startEditingDescription(product)}
              className="flex items-center gap-2 text-blue-600 hover:text-blue-700 transition-colors w-full justify-center py-2 bg-blue-50 rounded-lg hover:bg-blue-100"
            >
              <FileText className="w-4 h-4" />
              <span className="text-sm font-medium">Add description</span>
            </button>
          )}
        </div>
      </div>

      {product.hasPhoto && product.name.trim() && (
        <div className="absolute -top-2 -right-2 w-6 h-6 bg-green-500 rounded-full flex items-center justify-center shadow-md">
          <Check className="w-3.5 h-3.5 text-white" strokeWidth={3} />
        </div>
      )}
    </div>
  );

  // Active Services Section - MOVED TO SECOND POSITION AND BOLDER TEXT
  const renderActiveServices = () => (
    <div className="bg-white rounded-lg shadow-sm border border-gray-200 mb-6">
      <div className="px-4 py-3 border-b border-gray-100">
        <div className="flex items-center gap-2">
          <h2 className="text-lg font-bold text-gray-900">Active Services</h2>
          <span className="text-gray-400">|</span>
          <button className="text-blue-600 hover:text-blue-700 text-sm font-semibold flex items-center gap-1">
            <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M12 2L2 7l10 5 10-5-10-5zM2 17l10 5 10-5M2 12l10 5 10-5"/>
            </svg>
            Web Tech
          </button>
        </div>
      </div>

      <div className="px-4 py-3 border-b border-gray-100 flex items-center justify-between bg-gray-50/50">
        <span className="text-sm font-semibold text-gray-800">Available Leads Balance</span>
        <div className="flex items-center gap-4">
          <span className="text-sm font-semibold text-gray-600">Not Available</span>
          <button className="text-blue-600 hover:text-blue-700 text-sm font-semibold">
            Subscribe Now
          </button>
        </div>
      </div>

      <div className="px-4 py-2 bg-gray-50 border-b border-gray-100">
        <span className="text-sm font-bold text-gray-800">Additional Service</span>
      </div>

      <div className="divide-y divide-gray-100">
        {services.map((service) => (
          <div key={service.id} className="px-4 py-3 flex items-center justify-between hover:bg-gray-50 transition-colors">
            <div className="flex items-center gap-3">
              {service.icon}
              <span className="text-sm font-semibold text-gray-800">
                {service.name}
                {service.details && (
                  <span className="text-gray-900 font-bold ml-1">{service.details}</span>
                )}
              </span>
            </div>
            <div className="flex items-center gap-4">
              {service.status === 'enabled' ? (
                <span className="flex items-center gap-1 text-green-600 text-sm font-bold">
                  <Check className="w-4 h-4" />
                  Enabled
                </span>
              ) : (
                <span className="flex items-center gap-1 text-red-500 text-sm font-bold">
                  <X className="w-4 h-4" />
                  Disabled
                </span>
              )}
              <button className="text-blue-600 hover:text-blue-700 text-sm font-semibold">
                Settings
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );

  // Bottom Quote Request Section
  const renderQuoteRequestSection = () => (
    <div className="mt-6 grid grid-cols-1 lg:grid-cols-2 gap-6">
      <div className="bg-white rounded-lg shadow-md border border-gray-200 p-6">
        <h3 className="text-lg font-bold text-gray-900 mb-6 text-center">
          Tell us what you need, and we&apos;ll help you get quotes
        </h3>
        
        <form onSubmit={handleRequirementSubmit} className="space-y-4">
          <div className="flex items-center gap-4">
            <label className="text-sm text-gray-800 whitespace-nowrap font-semibold">
              I want quotes for
            </label>
            <input
              type="text"
              value={requirementInput}
              onChange={(e) => setRequirementInput(e.target.value)}
              placeholder="Enter Product / Service name"
              className="flex-1 px-4 py-2 border border-gray-300 rounded-md focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 text-sm"
              required
            />
          </div>
          
          <div className="flex justify-end">
            <button
              type="submit"
              disabled={isSubmittingRequirement || !requirementInput.trim()}
              className="px-6 py-2 bg-teal-500 hover:bg-teal-600 text-white font-bold rounded-md transition-colors disabled:bg-gray-400 disabled:cursor-not-allowed text-sm"
            >
              {isSubmittingRequirement ? 'Submitting...' : 'Submit Requirement'}
            </button>
          </div>
        </form>
      </div>

      <div className="hidden lg:block" />
    </div>
  );

  // Requirements Page Component
  const renderRequirementsPage = () => (
    <div className="space-y-6 animate-fadeIn">
      <div className="max-w-2xl mx-auto">
        <div className="bg-white rounded-2xl shadow-lg border border-gray-200 p-6 sm:p-8">
          <div className="mb-6">
            <h2 className="text-2xl sm:text-3xl font-bold text-gray-900 mb-2">
              Tell us what you need
            </h2>
            <p className="text-gray-600 font-medium">
              Describe your requirements and get connected with verified sellers
            </p>
          </div>

          <form onSubmit={handleRequirementSubmit} className="space-y-6">
            <div>
              <label className="block text-sm font-bold text-gray-800 mb-2">
                I want quotes for
              </label>
              <input
                type="text"
                value={requirementInput}
                onChange={(e) => setRequirementInput(e.target.value)}
                placeholder="Enter product or service name"
                className="w-full px-4 py-3 border-2 border-gray-300 rounded-lg focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-200 transition-all"
                required
              />
            </div>

            <button
              type="submit"
              disabled={isSubmittingRequirement || !requirementInput.trim()}
              className="w-full sm:w-auto px-8 py-3 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-lg transition-all transform hover:scale-105 disabled:bg-gray-400 disabled:cursor-not-allowed disabled:transform-none shadow-lg hover:shadow-xl flex items-center justify-center gap-2"
            >
              {isSubmittingRequirement ? (
                'Submitting...'
              ) : (
                <>
                  Submit Requirement
                  <ArrowRight className="w-5 h-5" />
                </>
              )}
            </button>
          </form>

          <div className="mt-8 pt-6 border-t border-gray-200">
            <div className="flex flex-wrap gap-4 text-sm text-gray-700 font-semibold">
              <div className="flex items-center gap-2">
                <Check className="w-4 h-4 text-green-500" />
                <span>Verified Sellers</span>
              </div>
              <div className="flex items-center gap-2">
                <Check className="w-4 h-4 text-green-500" />
                <span>Best Prices</span>
              </div>
              <div className="flex items-center gap-2">
                <Check className="w-4 h-4 text-green-500" />
                <span>Quick Response</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );

  // Dashboard Component - ACTIVE SERVICES MOVED TO SECOND POSITION
  const renderDashboard = () => (
    <div className="space-y-6 animate-fadeIn">
      {/* First: Messages Section */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Messages Section */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
          <div className="p-4 border-b border-gray-100 flex items-center gap-3 bg-gray-50">
            <div className="w-8 h-8 bg-blue-100 rounded-lg flex items-center justify-center">
              <MessageSquare className="w-4 h-4 text-blue-600" />
            </div>
            <h3 className="text-base font-bold text-gray-900">Messages</h3>
          </div>
          <div className="divide-y divide-gray-100">
            {messages.map((msg) => (
              <div key={msg.id} className="p-4 hover:bg-gray-50 transition-colors cursor-pointer">
                <div className="flex justify-between items-start mb-1">
                  <h4 className="font-bold text-gray-900 text-sm">{msg.sender}</h4>
                  <span className="text-xs text-gray-600 font-semibold flex items-center gap-1">
                    <Clock className="w-3 h-3" />
                    {msg.date}
                  </span>
                </div>
                <p className="text-xs text-gray-600 font-medium mb-1">{msg.company}</p>
                <p className="text-xs text-gray-500 font-medium">{msg.location}</p>
                <p className="text-sm text-gray-800 mt-2 font-semibold">{msg.message}</p>
              </div>
            ))}
          </div>
          <div className="p-3 border-t border-gray-100 text-center">
            <button className="text-blue-600 font-bold text-sm hover:text-blue-700">
              View All
            </button>
          </div>
        </div>

        {/* Relevant BuyLeads Section */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
          <div className="p-4 border-b border-gray-100 flex items-center gap-3 bg-gray-50">
            <div className="w-8 h-8 bg-purple-100 rounded-lg flex items-center justify-center">
              <TrendingIcon className="w-4 h-4 text-purple-600" />
            </div>
            <h3 className="text-base font-bold text-gray-900">Relevant BuyLeads (0)</h3>
          </div>
          <div className="p-8 text-center">
            <div className="mb-4">
              <h4 className="text-lg font-bold text-gray-800 mb-2">Sorry!</h4>
              <p className="text-sm text-gray-700 font-semibold mb-1">No BuyLeads for your current location preference.</p>
              <p className="text-sm text-gray-600 font-medium">Click below to view recommended BuyLeads</p>
            </div>
            <button className="px-6 py-2 bg-teal-500 hover:bg-teal-600 text-white font-bold rounded transition-colors text-sm">
              View recommended BuyLeads
            </button>
          </div>
        </div>

        {/* Recent BuyLeads Section */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
          <div className="p-4 border-b border-gray-100 flex items-center gap-3 bg-gray-50">
            <div className="w-8 h-8 bg-indigo-100 rounded-lg flex items-center justify-center">
              <TrendingIcon className="w-4 h-4 text-indigo-600" />
            </div>
            <h3 className="text-base font-bold text-gray-900">Recent BuyLeads (0)</h3>
          </div>
          <div className="p-8 text-center">
            <div className="mb-4">
              <div className="w-16 h-16 bg-blue-50 rounded-lg flex items-center justify-center mx-auto mb-3">
                <svg className="w-8 h-8 text-blue-300" fill="currentColor" viewBox="0 0 20 20">
                  <path d="M9 2a1 1 0 000 2h2a1 1 0 100-2H9z" />
                  <path fillRule="evenodd" d="M4 5a2 2 0 012-2 1 1 0 000 2H6a2 2 0 00-2 2v6a2 2 0 002 2h2a1 1 0 100-2H6V7h5a1 1 0 011 1v5h2V8a3 3 0 00-3-3H6z" clipRule="evenodd" />
                </svg>
              </div>
              <h4 className="text-base font-bold text-gray-800 mb-2">You have no Buy Leads yet</h4>
              <p className="text-sm text-gray-600 font-medium mb-4">New buyers are looking for your products. Help them find you easily.</p>
            </div>
            <button className="px-6 py-2 bg-teal-500 hover:bg-teal-600 text-white font-bold rounded transition-colors text-sm">
              Add your products and services
            </button>
          </div>
        </div>
      </div>

      {/* Second: Active Services Section */}
      {renderActiveServices()}

      {/* Third: Improve Catalog Quality Section */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
        <div className="p-4 border-b border-gray-100 flex items-center justify-between bg-gray-50">
          <h3 className="text-base font-bold text-gray-900">Improve your Catalog Quality</h3>
          <button className="text-blue-600 font-bold text-sm hover:text-blue-700">
            View All Products
          </button>
        </div>
        <div className="p-4">
          <p className="text-sm text-gray-700 font-semibold mb-4">
            You have <span className="font-bold text-gray-900">{missingPriceCount} products</span> with missing price details. Buyers are likely to show interest in products with price.
          </p>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {products.filter(p => !p.price).slice(0, 4).map((product) => (
              <div key={product.id} className="border border-gray-200 rounded-lg p-3 hover:shadow-md transition-shadow bg-white">
                <div className="w-20 h-20 mx-auto bg-gray-100 rounded-lg mb-3 flex items-center justify-center overflow-hidden">
                  {product.hasPhoto && product.photoUrl ? (
                    <img src={product.photoUrl} alt={product.name} className="w-full h-full object-cover" />
                  ) : (
                    <div className="w-12 h-12 bg-gray-200 rounded flex items-center justify-center">
                      <Camera className="w-6 h-6 text-gray-400" />
                    </div>
                  )}
                </div>
                <p className="text-xs font-bold text-gray-900 truncate mb-2 text-center">{product.name || 'Unnamed'}</p>
                <button 
                  onClick={() => {
                    const price = prompt(`Enter price for ${product.name || 'this product'}:`);
                    if (price) {
                      setProducts(prev => prev.map(p => 
                        p.id === product.id ? { ...p, price } : p
                      ));
                    }
                  }}
                  className="w-full py-1.5 px-3 bg-teal-500 text-white text-xs font-bold rounded hover:bg-teal-600 transition-colors flex items-center justify-center gap-1"
                >
                  <Plus className="w-3 h-3" />
                  Add Price
                </button>
              </div>
            ))}
          </div>
        </div>
      </div>

      {renderQuoteRequestSection()}
    </div>
  );

  // Promotional Banner Component
  const renderPromoBanner = () => (
    <div className="bg-gradient-to-r from-purple-900 via-purple-800 to-pink-600 relative overflow-hidden">
      <div className="absolute top-0 left-0 w-full h-full overflow-hidden pointer-events-none">
        <div className="absolute top-2 left-4 text-yellow-400 text-lg">✦</div>
        <div className="absolute top-6 left-12 text-green-400 text-sm">✦</div>
        <div className="absolute top-4 left-20 text-blue-400 text-xs">✦</div>
        <div className="absolute bottom-2 left-8 text-yellow-300 text-sm">✦</div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3">
        <div className="flex flex-col lg:flex-row items-center justify-between gap-4">
          <div className="flex flex-col sm:flex-row items-center gap-4 flex-shrink-0">
            <div className="relative">
              <div className="bg-gradient-to-r from-orange-500 to-yellow-500 text-white text-xs font-bold px-3 py-1 rounded shadow-lg">
                Limited Time Offer
              </div>
            </div>
            <div className="text-white text-sm font-bold">
              ₹3,000 Off On Yearly Plan
            </div>
          </div>

          <div className="text-center flex-1 px-4">
            <p className="text-white text-base font-bold">
              Enjoy our paid listing for as low as <span className="line-through opacity-70">₹35,000</span> <span className="font-bold text-lg">₹32,000/-</span> year
            </p>
            <p className="text-white/90 text-sm mt-0.5 font-semibold">
              + Choose One <span className="font-bold">FREE</span> 6-Month Subscription From <span className="font-bold text-yellow-300">Live Keeping / Vyapar</span>
            </p>
          </div>

          <div className="flex-shrink-0">
            <button className="bg-yellow-400 hover:bg-yellow-300 text-gray-900 font-bold px-6 py-2 rounded shadow-lg transition-all duration-200 text-sm">
              Avail Offer
            </button>
          </div>
        </div>
      </div>
    </div>
  );

  // Post Buy Requirement Floating Button
  const renderFloatingButton = () => (
    currentStep === 'dashboard' && (
      <div className="fixed right-0 top-1/2 transform -translate-y-1/2 z-50">
        <button 
          className="bg-sky-400 hover:bg-sky-500 text-white font-bold py-4 px-2 rounded-l-lg shadow-lg transition-all"
          style={{ writingMode: 'vertical-rl', textOrientation: 'mixed' }}
        >
          Post Buy Requirement
        </button>
      </div>
    )
  );

  return (
    <div className="min-h-screen bg-gray-50">
      {renderPromoBanner()}
      {renderFloatingButton()}
      
      <div className="py-6">
        <div className="">
          <div className="bg-white rounded-xl shadow-sm overflow-hidden">
            
            {/* Progress Header - Only show if not on requirements or dashboard page */}
            {currentStep !== 'requirements' && currentStep !== 'dashboard' && (
              <div className="bg-gradient-to-r from-gray-50 to-white p-6 border-b">
                <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6">
                  
                  <div className="flex items-center gap-4">
                    <div className="relative flex-shrink-0">
                      <svg className="w-24 h-24 transform -rotate-90">
                        <circle cx="48" cy="48" r="40" stroke="#e5e7eb" strokeWidth="6" fill="white" />
                        <circle
                          cx="48"
                          cy="48"
                          r="40"
                          stroke={totalMissing === 0 ? "#10b981" : "#f59e0b"}
                          strokeWidth="6"
                          fill="none"
                          strokeDasharray={`${([30, 65, 90][activeStep] / 100) * 251.2} 251.2`}
                          strokeLinecap="round"
                          className="transition-all duration-500"
                        />
                      </svg>
                      <div className="absolute inset-0 flex flex-col items-center justify-center">
                        <span className="text-3xl font-bold text-gray-900">{3 - activeStep}</span>
                        <span className="text-xs text-gray-600 font-semibold">Steps Left</span>
                      </div>
                    </div>

                    <div>
                      <h1 className="text-2xl font-bold text-gray-900">
                        Complete Your Profile to Become a{' '}
                        <span className="text-green-600 bg-green-50 px-2 py-1 rounded-lg">Verified Seller</span>
                      </h1>
                      <div className="flex items-center gap-4 mt-2 text-sm text-gray-700 font-semibold">
                        <span className="flex items-center gap-1">
                          <TrendingUp className="w-4 h-4 text-blue-500" />
                          Higher listing priority
                        </span>
                        <span className="flex items-center gap-1">
                          <Users className="w-4 h-4 text-green-500" />
                          More buyer enquiries
                        </span>
                      </div>
                    </div>
                  </div>

                  {currentStep === 'photos' && totalMissing > 0 && (
                    <div className="flex gap-3 text-sm">
                      {missingPhotoCount > 0 && (
                        <div className="px-3 py-2 bg-orange-50 rounded-lg border border-orange-200">
                          <span className="font-bold text-orange-600">{missingPhotoCount}</span>
                          <span className="text-gray-700 font-semibold ml-1">Photo{missingPhotoCount > 1 ? 's' : ''} needed</span>
                        </div>
                      )}
                      {missingNameCount > 0 && (
                        <div className="px-3 py-2 bg-orange-50 rounded-lg border border-orange-200">
                          <span className="font-bold text-orange-600">{missingNameCount}</span>
                          <span className="text-gray-700 font-semibold ml-1">Name{missingNameCount > 1 ? 's' : ''} needed</span>
                        </div>
                      )}
                    </div>
                  )}
                </div>

                <div className="flex items-center justify-center mt-8 max-w-2xl mx-auto">
                  {['Basic Details', 'Business Profile', 'Products & Photos'].map((step, index) => (
                    <React.Fragment key={step}>
                      <div className="flex flex-col items-center">
                        <div className={`w-8 h-8 rounded-full flex items-center justify-center transition-all ${
                          index < activeStep ? 'bg-green-100 border-2 border-green-500'
                            : index === activeStep ? 'bg-blue-600 border-2 border-blue-600 text-white'
                            : 'bg-white border-2 border-gray-300'
                        }`}>
                          {index < activeStep ? <Check className="w-4 h-4 text-green-600" /> :
                            <span className="text-sm font-bold">{index + 1}</span>}
                        </div>
                        <span className={`text-xs mt-1.5 font-bold ${index === activeStep ? 'text-blue-600' : index < activeStep ? 'text-green-600' : 'text-gray-600'}`}>
                          {step}
                        </span>
                      </div>
                      {index < 2 && (
                        <div className={`flex-1 h-0.5 mx-2 transition-all ${
                          index < activeStep
                            ? 'bg-green-500'
                            : 'bg-gray-300'
                        }`} />
                      )}
                    </React.Fragment>
                  ))}
                </div>
              </div>
            )}

            {/* Dashboard Header */}
            {currentStep === 'dashboard' && (
              <div className="bg-white p-4 border-b">
                <div className="flex items-center justify-between">
                  <h1 className="text-xl font-bold text-gray-900">Seller Dashboard</h1>
                  <button 
                    onClick={() => setCurrentStep('basic')}
                    className="flex items-center gap-2 px-4 py-2 text-gray-700 hover:text-gray-900 transition-colors text-sm font-semibold"
                  >
                    <ChevronLeft className="w-4 h-4" />
                    Back to Start
                  </button>
                </div>
              </div>
            )}

            {/* Content Section */}
            <div className="p-6">
              {/* Error Message Display */}
              {photoError && (
                <div className="mb-4 p-4 bg-red-50 border border-red-200 rounded-xl flex items-center gap-3">
                  <AlertCircle className="w-5 h-5 text-red-500 flex-shrink-0" />
                  <p className="text-sm text-red-700 font-semibold">{photoError}</p>
                  <button 
                    onClick={() => setPhotoError(null)}
                    className="ml-auto text-red-500 hover:text-red-700"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              )}

              <form hidden={activeStep > 1} className="max-w-3xl mx-auto text-sm font-semibold text-gray-700 [&_em]:text-red-500 [&_small]:block [&_small]:mt-1 [&_small]:text-gray-500 [&_small]:font-normal [&_input]:mt-2 [&_input]:w-full [&_input]:rounded-lg [&_input]:border [&_input]:border-gray-300 [&_input]:p-3 [&_input]:font-normal [&_select]:mt-2 [&_select]:w-full [&_select]:rounded-lg [&_select]:border [&_select]:border-gray-300 [&_select]:p-3 [&_select]:font-normal [&_select]:bg-white [&_textarea]:mt-2 [&_textarea]:w-full [&_textarea]:rounded-lg [&_textarea]:border [&_textarea]:border-gray-300 [&_textarea]:p-3 [&_textarea]:font-normal"
                onSubmit={e => {e.preventDefault();setCurrentStep(activeStep === 0 ? 'profile' : 'photos');}}>
          <fieldset disabled={activeStep !== 0} hidden={activeStep !== 0}>
            <h2 className="text-xl font-bold text-gray-900 mb-2">Create your business listing</h2>
            <p className="text-sm text-gray-600">Tell us the basics. It takes about 2 minutes.</p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 mt-5">
              <label>Business Name / Display Name <em>*</em><input required placeholder="Name shown on your listing" /></label>
              <label>Company Name / Billing Name <em>*</em><input required placeholder="Registered company name" /><small>Invoices use this name</small></label>
              <div className="space-y-4">
                <label className="block">
                  Business Type <em>*</em>
                  <select
                    required
                    name={businessType === 'Other' ? undefined : 'businessType'}
                    value={businessType}
                    onChange={event => setBusinessType(event.target.value)}
                  >
                    <option value="">Select type</option>
                    {options(businessTypes)}
                  </select>
                </label>
                {businessType === 'Other' && (
                  <label className="block">
                    Specify Business Type <em>*</em>
                    <input
                      name="businessType"
                      required
                      pattern=".*\S.*"
                      title="Enter your business type."
                      placeholder="Enter your business type"
                    />
                  </label>
                )}
              </div>
              <label>Contact Person <em>*</em><input required placeholder="Full name" /></label>
              <label>Country <em>*</em><select required defaultValue=""><option value="">Select country</option>{options(defaultCountries.map(c => c[0]))}</select></label>
              <label>City / Port <em>*</em><input required list="cities" placeholder="Select city or port" /><datalist id="cities">{options(ports)}</datalist></label>
              <label className="sm:col-span-2">Complete Address <em>*</em><input required placeholder="Street, area, postal code" /></label>
              <div><label htmlFor="mobile">Mobile Number <em>*</em></label><div className="flex gap-2 [&_select]:max-w-28">
                <select aria-label="Country calling code" defaultValue="in">{defaultCountries.map(([,code,dial]) => <option key={code} value={code}>{code.toUpperCase()} +{dial}</option>)}</select>
                <input id="mobile" type="tel" required placeholder="Mobile number" />
              </div></div>
              <label>Email <em>*</em><input type="email" required placeholder="name@company.com" /></label>
            </div>
          </fieldset>
          <fieldset disabled={activeStep !== 1} hidden={activeStep !== 1}>
            <h2 className="text-xl font-bold text-gray-900 mb-2">Tell buyers about your business</h2>
            <p className="text-sm text-gray-600">The more you share, the more buyers trust you.</p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 mt-5">
              <label>Marine Category <em>*</em><select required value={category} onChange={e => setCategory(e.target.value)}><option value="">Select main category</option>{options(marineCategories.map(c => c.name))}</select></label>
              <label>Year Started <em>*</em><select required defaultValue=""><option value="">Select year</option>{options(Array.from({length: 150}, (_, i) => String(new Date().getFullYear() - i)))}</select></label>
              <label className="sm:col-span-2">Products / Services Offered <em>*</em><input required list="offers" placeholder="Add all your products and services" />
                <datalist id="offers">{options(marineCategories.find(c => c.name === category)?.services || [])}</datalist>
              </label>
              <label>Ports / Regions Served<input list="cities" placeholder="Select ports or regions" /></label>
              <label>GST / VAT / Tax ID<input placeholder="Enter tax or registration number" /><small>Optional.</small></label>
              <label className="sm:col-span-2">About Your Business <em>*</em><textarea required placeholder="Highlight your main strengths, products and services" /></label>
              <div className="sm:col-span-2">Certifications
                <div className="flex flex-wrap gap-2 mt-2 [&_button]:rounded-full [&_button]:border [&_button]:px-3 [&_button]:py-1 [&_button[aria-pressed=true]]:bg-blue-50 [&_button[aria-pressed=true]]:text-blue-700">{['ISO 9001','Class approved','IMPA member','Other'].map(c =>
                  <button key={c} type="button" aria-pressed={certs.includes(c)} onClick={() => setCerts(certs.includes(c) ? certs.filter(v => v !== c) : [...certs,c])}>{certs.includes(c) ? '?' : '+'} {c}</button>)}</div>
              </div>
              <details className="sm:col-span-2"><summary className="text-blue-600 cursor-pointer list-none">+ More details <span>(optional: website, social links, working hours, offers)</span></summary>
                {['Website','Social links','Working hours','Offers'].map(label => <input key={label} aria-label={label} placeholder={label} />)}
              </details>
            </div>
          </fieldset>
                <div className="flex justify-between items-center mt-6">
                  {activeStep === 0 ? <span>Step 1 of 3</span> : <button type="button" className="px-6 py-2.5 border rounded-xl" onClick={()=>setCurrentStep('basic')}>Back</button>}
                  <button type="submit" className="flex items-center gap-2 rounded-xl bg-blue-600 px-8 py-3 text-white font-bold hover:bg-blue-700">Continue <ChevronRight size={16}/></button>
                </div>
              </form>
              {activeStep < 2 ? null : currentStep === 'photos' ? (
                <div className="space-y-6">
                  <div><h2 className="text-xl font-bold text-gray-900">Add your products and services</h2>
                    <p className="text-sm text-gray-600">Add at least 3 listings with clear photos.</p></div>
                  {/* Products Grid */}
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {products.map(renderProductCard)}
                  </div>

                  <button type="button" className="text-blue-600 font-semibold text-sm" onClick={()=>setProducts(prev=>[...prev,{id:generateProductId(),name:'',hasPhoto:false}])}>+ Add another product or service</button>
                  {/* Action Buttons */}
                  <div className="flex justify-end gap-3 pt-4 border-t">
                    <button
                      onClick={() => setCurrentStep('profile')}
                      className="px-6 py-2.5 border border-gray-300 text-gray-800 text-sm font-bold rounded-xl hover:bg-gray-50 transition-colors"
                    >
                      Back
                    </button>
                    <button
                      onClick={handleComplete}
                      className={`px-8 py-2.5 text-white text-sm font-bold rounded-xl transition-all transform hover:scale-105 focus:outline-none focus:ring-2 focus:ring-green-500 focus:ring-offset-2 ${
                        totalMissing === 0
                          ? 'bg-green-600 hover:bg-green-700'
                          : 'bg-gray-400 cursor-not-allowed'
                      }`}
                      disabled={totalMissing > 0}
                    >
                      Finish and go to Dashboard
                    </button>
                  </div>
                </div>
              ) : currentStep === 'requirements' ? (
                renderRequirementsPage()
              ) : (
                renderDashboard()
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
