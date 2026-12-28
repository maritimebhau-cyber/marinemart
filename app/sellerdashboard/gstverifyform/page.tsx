'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { defaultCountries } from 'react-international-phone';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Bell,
  Camera,
  Check,
  ChevronDown,
  ChevronLeft,
  Clock,
  Edit2,
  Mail,
  MessageCircle,
  MessageSquare,
  Plus,
  Shield,
  TrendingUp as TrendingIcon,
  X,
} from 'lucide-react';
import { marineCategories } from '../../component/Home/marineCategories';
import PortPicker from './PortPicker';
import { getMarketplaceRole, setMarketplaceRole } from '../../lib/marketplaceRole';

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

const certificationOptions = ['ISO 9001', 'Class approved', 'IMPA member', 'Other'];

const steps = [
  { key: 'basic' as const, label: 'Basic Details' },
  { key: 'profile' as const, label: 'Business Profile' },
  { key: 'photos' as const, label: 'Products & Photos' },
];

const createProduct = (): Product => ({
  id: `product-${Math.random().toString(36).slice(2, 11)}`,
  name: '',
  hasPhoto: false,
  photoUrl: '',
  description: '',
  price: '',
});

const fieldClass =
  'mt-1.5 h-11 w-full rounded-lg border border-gray-300 bg-white px-3.5 text-sm text-gray-900 placeholder:text-gray-400 outline-none transition-colors focus:border-[#0D7A6F] focus:ring-1 focus:ring-[#0D7A6F]';

const selectClass =
  'h-11 w-full cursor-pointer appearance-none rounded-lg border border-gray-300 bg-white pl-3.5 pr-9 text-sm text-gray-800 outline-none transition-colors focus:border-[#0D7A6F] focus:ring-1 focus:ring-[#0D7A6F]';

const labelClass = 'block text-xs font-semibold text-gray-700';

export default function Page() {
  return <SellerOnboardingForm />;
}

function SellerOnboardingForm() {
  const [currentStep, setCurrentStep] = useState<'basic' | 'profile' | 'photos' | 'dashboard'>('basic');
  const activeStep = currentStep === 'basic' ? 0 : currentStep === 'profile' ? 1 : 2;

  useEffect(() => {
    if (getMarketplaceRole() === 'seller') setCurrentStep('dashboard');
  }, []);

  // Step 1: Basic Details
  const [displayName, setDisplayName] = useState('');
  const [companyName, setCompanyName] = useState('');
  const [businessType, setBusinessType] = useState('');
  const [customBusinessType, setCustomBusinessType] = useState('');
  const [contactPerson, setContactPerson] = useState('');
  const [country, setCountry] = useState('');
  const [cityPort, setCityPort] = useState('');
  const [customCityPort, setCustomCityPort] = useState('');
  const [address, setAddress] = useState('');
  const [dialCode, setDialCode] = useState('in');
  const [mobile, setMobile] = useState('');
  const [email, setEmail] = useState('');

  // Step 2: Business Profile
  const [category, setCategory] = useState('');
  const [yearStarted, setYearStarted] = useState('');
  const [offeredServices, setOfferedServices] = useState<string[]>([]);
  const [servedRegions, setServedRegions] = useState<string[]>([]);
  const [taxId, setTaxId] = useState('');
  const [about, setAbout] = useState('');
  const [certs, setCerts] = useState<string[]>(['ISO 9001', 'Class approved']);
  const [showOtherCert, setShowOtherCert] = useState(false);
  const [otherCert, setOtherCert] = useState('');
  const certInputRef = useRef<HTMLInputElement>(null);
  const [showMoreDetails, setShowMoreDetails] = useState(false);
  const [website, setWebsite] = useState('');
  const [socialLinks, setSocialLinks] = useState('');
  const [workingHours, setWorkingHours] = useState('');
  const [offers, setOffers] = useState('');
  const [stepError, setStepError] = useState<string | null>(null);

  // Step 3: Products & Photos
  const fileInputRefs = useRef<Record<string, HTMLInputElement | null>>({});
  const [products, setProducts] = useState<Product[]>(() => [
    { id: 'product-1', name: '', hasPhoto: false, photoUrl: '', description: '', price: '' },
    { id: 'product-2', name: '', hasPhoto: false, photoUrl: '', description: '', price: '' },
    { id: 'product-3', name: '', hasPhoto: false, photoUrl: '', description: '', price: '' },
  ]);
  const [editingDescription, setEditingDescription] = useState<string | null>(null);
  const [tempDescription, setTempDescription] = useState('');
  const [photoError, setPhotoError] = useState<string | null>(null);

  // Dashboard state (after finishing)
  const [requirementInput, setRequirementInput] = useState('');
  const [isSubmittingRequirement, setIsSubmittingRequirement] = useState(false);
  const [requirementSubmitted, setRequirementSubmitted] = useState(false);

  const [messages] = useState<Message[]>([
    {
      id: '1',
      sender: 'Rajiv Harlalka',
      company: 'Nextgen Business Support Services Private Limited',
      location: 'Kolkata',
      message: 'Call attempted - incoming',
      date: '12th Feb',
      type: 'incoming',
    },
    {
      id: '2',
      sender: 'Hemant Mewada',
      company: 'Bhavyansh Trading, Dewas',
      location: 'Dewas',
      message: 'Hi Ritik, Caplers Solutions Indore has received your Enquiry',
      date: '12th Feb',
      type: 'enquiry',
    },
    {
      id: '3',
      sender: 'ANAND Jonwal',
      company: 'Bizzestabh Solution, Indore',
      location: 'Indore',
      message: 'Hi Ritik, Bizzestabh Solution, Indore has received your Enquiry',
      date: '12th Feb',
      type: 'enquiry',
    },
  ]);

  const [services] = useState<Service[]>([
    {
      id: '1',
      name: 'Preferred Number',
      details: '+91-8045734240,7092',
      icon: <Shield className="h-4 w-4 text-blue-600" />,
      status: 'enabled',
    },
    {
      id: '2',
      name: 'Click to SMS',
      icon: <MessageCircle className="h-4 w-4 text-blue-500" />,
      status: 'enabled',
    },
    {
      id: '3',
      name: 'Tender Alerts',
      icon: <Bell className="h-4 w-4 text-orange-500" />,
      status: 'disabled',
    },
    {
      id: '4',
      name: 'BuyLeads Alert',
      icon: <TrendingIcon className="h-4 w-4 text-green-600" />,
      status: 'enabled',
    },
    {
      id: '5',
      name: 'Enquiry Alert on SMS',
      icon: <Mail className="h-4 w-4 text-green-500" />,
      status: 'disabled',
    },
  ]);

  const yearOptions = useMemo(() => {
    const currentYear = new Date().getFullYear();
    return Array.from({ length: 127 }, (_, i) => String(currentYear - i));
  }, []);

  const availableServices = useMemo(() => {
    if (category) {
      return marineCategories.find((item) => item.name === category)?.services ?? [];
    }
    return Array.from(new Set(marineCategories.flatMap((item) => item.services)));
  }, [category]);

  const completedListingsCount = products.filter((p) => p.hasPhoto && p.name.trim()).length;
  const productsComplete = completedListingsCount >= 3;
  const missingPhotoCount = products.filter((p) => !p.hasPhoto).length;
  const missingNameCount = products.filter((p) => !p.name.trim()).length;
  const missingPriceCount = products.filter((p) => !p.price?.trim()).length;

  const profileStrength = activeStep === 0 ? 30 : activeStep === 1 ? 65 : productsComplete ? 100 : 90;

  const checklist = [
    { label: 'Account created', done: true },
    { label: 'Basic details', done: activeStep > 0 },
    { label: 'Business profile', done: activeStep > 1 },
    { label: 'Products and photos', done: productsComplete },
  ];

  const customCerts = certs.filter((cert) => !certificationOptions.includes(cert));
  const certDraft = otherCert.trim().replace(/\s+/g, ' ');
  const certName = [...certificationOptions, ...customCerts].find(
    (cert) => cert.toLowerCase() === certDraft.toLowerCase()
  ) ?? certDraft;
  const certError = certName === 'Other'
    ? 'Enter the name of the certification.'
    : certs.includes(certName) ? 'This certification is already selected.' : '';

  const addCertification = () => {
    if (!certName || certError) return;
    setCerts((prev) => [...prev, certName]);
    setOtherCert('');
  };

  // Step navigation
  const handleBasicSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setStepError(null);
    setCurrentStep('profile');
  };

  const handleProfileSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (offeredServices.length === 0) {
      setStepError('Please select at least one product or service offered.');
      return;
    }
    if (showOtherCert) addCertification();
    setStepError(null);
    setCurrentStep('photos');
  };

  const handleAddService = (service: string) => {
    if (!service || offeredServices.includes(service)) return;
    setOfferedServices((prev) => [...prev, service]);
    setStepError(null);
  };

  const handleAddRegion = (region: string) => {
    if (!region || servedRegions.includes(region)) return;
    setServedRegions((prev) => [...prev, region]);
  };

  const toggleCert = (cert: string) => {
    if (cert === 'Other') {
      setShowOtherCert((open) => !open);
      return;
    }
    setCerts((prev) => (prev.includes(cert) ? prev.filter((item) => item !== cert) : [...prev, cert]));
  };

  // Product handlers
  const handleFileSelect = (productId: string, event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    setPhotoError(null);
    if (!file) return;

    if (!['image/jpeg', 'image/png'].includes(file.type)) {
      setPhotoError('Please select a JPG or PNG image file.');
      event.target.value = '';
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setPhotoError('File size must be 5MB or smaller.');
      event.target.value = '';
      return;
    }

    const reader = new FileReader();
    reader.onload = (loadEvent) => {
      const photoUrl = loadEvent.target?.result as string;
      setProducts((prev) => prev.map((p) => (p.id === productId ? { ...p, hasPhoto: true, photoUrl } : p)));
    };
    reader.onerror = () => setPhotoError('Could not read the selected image file.');
    reader.readAsDataURL(file);
    event.target.value = '';
  };

  const triggerFileInput = (productId: string) => {
    fileInputRefs.current[productId]?.click();
  };

  const removePhoto = (productId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setProducts((prev) => prev.map((p) => (p.id === productId ? { ...p, hasPhoto: false, photoUrl: undefined } : p)));
    if (fileInputRefs.current[productId]) {
      fileInputRefs.current[productId]!.value = '';
    }
  };

  const updateProductName = (productId: string, value: string) => {
    setProducts((prev) => prev.map((p) => (p.id === productId ? { ...p, name: value } : p)));
    if (photoError) setPhotoError(null);
  };

  const startEditingDescription = (product: Product) => {
    setEditingDescription(product.id);
    setTempDescription(product.description || '');
    setPhotoError(null);
  };

  const saveDescription = (productId: string) => {
    if (!tempDescription.trim()) {
      setPhotoError('Description cannot be empty.');
      return;
    }
    setProducts((prev) => prev.map((p) => (p.id === productId ? { ...p, description: tempDescription.trim() } : p)));
    setEditingDescription(null);
    setTempDescription('');
    setPhotoError(null);
  };

  const removeProductCard = (productId: string) => {
    setProducts((prev) => prev.filter((p) => p.id !== productId));
    if (editingDescription === productId) {
      setEditingDescription(null);
      setTempDescription('');
    }
  };

  const handleFinish = () => {
    if (!productsComplete) {
      const reasons: string[] = [];
      if (missingPhotoCount > 0) reasons.push(`${missingPhotoCount} photo${missingPhotoCount > 1 ? 's' : ''}`);
      if (missingNameCount > 0) reasons.push(`${missingNameCount} product / service name${missingNameCount > 1 ? 's' : ''}`);
      setPhotoError(`Please add at least 3 listings with both a photo and name (missing ${reasons.join(' and ')}).`);
      return;
    }
    setPhotoError(null);
    setMarketplaceRole('seller');
    setCurrentStep('dashboard');
  };

  const handleRequirementSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!requirementInput.trim()) return;
    setIsSubmittingRequirement(true);
    setTimeout(() => {
      setIsSubmittingRequirement(false);
      setRequirementSubmitted(true);
      setRequirementInput('');
    }, 600);
  };

  const renderDashboard = () => (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 rounded-xl border border-gray-200 bg-white px-5 py-4 shadow-sm">
        <div>
          <h1 className="text-xl font-bold text-gray-900">
            {displayName ? `${displayName} — Seller Dashboard` : 'Seller Dashboard'}
          </h1>
          <p className="text-xs text-gray-500 mt-0.5">
            Profile strength: {profileStrength}%{category ? ` · ${category}` : ''}
          </p>
        </div>
        <button
          type="button"
          onClick={() => setCurrentStep('basic')}
          className="inline-flex items-center gap-1.5 rounded-lg border border-gray-300 px-4 py-2 text-sm font-semibold text-gray-700 hover:bg-gray-50 transition-colors"
        >
          <ChevronLeft className="h-4 w-4" />
          Edit Business Listing
        </button>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm">
          <div className="flex items-center gap-3 border-b border-gray-100 bg-gray-50 p-4">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-100">
              <MessageSquare className="h-4 w-4 text-blue-600" />
            </div>
            <h3 className="text-base font-bold text-gray-900">Messages</h3>
          </div>
          <div className="divide-y divide-gray-100">
            {messages.map((msg) => (
              <div key={msg.id} className="cursor-pointer p-4 transition-colors hover:bg-gray-50">
                <div className="mb-1 flex items-start justify-between">
                  <h4 className="text-sm font-bold text-gray-900">{msg.sender}</h4>
                  <span className="flex items-center gap-1 text-xs font-semibold text-gray-600">
                    <Clock className="h-3 w-3" />
                    {msg.date}
                  </span>
                </div>
                <p className="mb-1 text-xs font-medium text-gray-600">{msg.company}</p>
                <p className="text-xs font-medium text-gray-500">{msg.location}</p>
                <p className="mt-2 text-sm font-semibold text-gray-800">{msg.message}</p>
              </div>
            ))}
          </div>
        </div>

        <div className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm">
          <div className="flex items-center gap-3 border-b border-gray-100 bg-gray-50 p-4">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-purple-100">
              <TrendingIcon className="h-4 w-4 text-purple-600" />
            </div>
            <h3 className="text-base font-bold text-gray-900">Relevant BuyLeads (0)</h3>
          </div>
          <div className="p-8 text-center">
            <h4 className="mb-2 text-lg font-bold text-gray-800">Sorry!</h4>
            <p className="mb-1 text-sm font-semibold text-gray-700">No BuyLeads for your current location preference.</p>
            <p className="mb-4 text-sm font-medium text-gray-600">Click below to view recommended BuyLeads</p>
            <button
              type="button"
              className="rounded-lg bg-[#0D7A6F] px-5 py-2 text-sm font-bold text-white transition-colors hover:bg-[#0B665D]"
            >
              View recommended BuyLeads
            </button>
          </div>
        </div>

        <div className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm">
          <div className="flex items-center gap-3 border-b border-gray-100 bg-gray-50 p-4">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-100">
              <TrendingIcon className="h-4 w-4 text-indigo-600" />
            </div>
            <h3 className="text-base font-bold text-gray-900">Recent BuyLeads (0)</h3>
          </div>
          <div className="p-8 text-center">
            <h4 className="mb-2 text-base font-bold text-gray-800">You have no Buy Leads yet</h4>
            <p className="mb-4 text-sm font-medium text-gray-600">
              New buyers are looking for your products. Help them find you easily.
            </p>
            <button
              type="button"
              onClick={() => setCurrentStep('photos')}
              className="rounded-lg bg-[#0D7A6F] px-5 py-2 text-sm font-bold text-white transition-colors hover:bg-[#0B665D]"
            >
              Add your products and services
            </button>
          </div>
        </div>
      </div>

      <div className="rounded-xl border border-gray-200 bg-white shadow-sm overflow-hidden">
        <div className="flex items-center justify-between border-b border-gray-100 px-4 py-3">
          <h2 className="text-lg font-bold text-gray-900">Active Services</h2>
          <span className="text-xs font-semibold text-gray-500">Available Leads Balance: Not Available</span>
        </div>
        <div className="divide-y divide-gray-100">
          {services.map((service) => (
            <div key={service.id} className="flex items-center justify-between px-4 py-3 transition-colors hover:bg-gray-50">
              <div className="flex items-center gap-3">
                {service.icon}
                <span className="text-sm font-semibold text-gray-800">
                  {service.name}
                  {service.details && <span className="ml-1 font-bold text-gray-900">{service.details}</span>}
                </span>
              </div>
              {service.status === 'enabled' ? (
                <span className="flex items-center gap-1 text-sm font-bold text-[#0D7A6F]">
                  <Check className="h-4 w-4" />
                  Enabled
                </span>
              ) : (
                <span className="flex items-center gap-1 text-sm font-bold text-red-500">
                  <X className="h-4 w-4" />
                  Disabled
                </span>
              )}
            </div>
          ))}
        </div>
      </div>

      <div className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm">
        <div className="flex items-center justify-between border-b border-gray-100 bg-gray-50 p-4">
          <h3 className="text-base font-bold text-gray-900">Improve your Catalog Quality</h3>
          <span className="text-sm font-semibold text-gray-600">{missingPriceCount} missing price</span>
        </div>
        <div className="grid grid-cols-2 gap-4 p-4 md:grid-cols-4">
          {products.slice(0, 4).map((product, idx) => (
            <div key={product.id} className="rounded-lg border border-gray-200 bg-white p-3">
              <div className="mx-auto mb-3 flex h-20 w-20 items-center justify-center overflow-hidden rounded-lg bg-gray-100">
                {product.hasPhoto && product.photoUrl ? (
                  <img src={product.photoUrl} alt={product.name || `Listing ${idx + 1}`} className="h-full w-full object-cover" />
                ) : (
                  <Camera className="h-6 w-6 text-gray-400" />
                )}
              </div>
              <p className="mb-2 truncate text-center text-xs font-bold text-gray-900">
                {product.name || `Product / service ${idx + 1}`}
              </p>
              <button
                type="button"
                onClick={() => {
                  const price = window.prompt(`Enter price for ${product.name || `listing ${idx + 1}`}:`);
                  if (price) {
                    setProducts((prev) => prev.map((p) => (p.id === product.id ? { ...p, price } : p)));
                  }
                }}
                className="flex w-full items-center justify-center gap-1 rounded bg-[#0D7A6F] px-3 py-1.5 text-xs font-bold text-white hover:bg-[#0B665D]"
              >
                <Plus className="h-3 w-3" />
                {product.price ? product.price : 'Add Price'}
              </button>
            </div>
          ))}
        </div>
      </div>

      <div className="max-w-xl rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
        <h3 className="mb-4 text-base font-bold text-gray-900">Tell us what you need, and we&apos;ll help you get quotes</h3>
        <form onSubmit={handleRequirementSubmit} className="flex flex-col gap-3 sm:flex-row">
          <input
            type="text"
            name="dashboardRequirement"
            value={requirementInput}
            onChange={(e) => {
              setRequirementInput(e.target.value);
              if (requirementSubmitted) setRequirementSubmitted(false);
            }}
            placeholder="Enter Product / Service name"
            className="flex-1 rounded-lg border border-gray-300 px-3.5 py-2 text-sm outline-none focus:border-[#0D7A6F] focus:ring-1 focus:ring-[#0D7A6F]"
            required
          />
          <button
            type="submit"
            disabled={isSubmittingRequirement || !requirementInput.trim()}
            className="rounded-lg bg-[#0D7A6F] px-5 py-2 text-sm font-bold text-white transition-colors hover:bg-[#0B665D] disabled:opacity-50"
          >
            {isSubmittingRequirement ? 'Submitting...' : 'Submit Requirement'}
          </button>
        </form>
        {requirementSubmitted && (
          <p className="mt-2 text-xs font-semibold text-[#0D7A6F]">Requirement noted.</p>
        )}
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#F5F6F8]">
      {/* Top MarineMart Bar */}
      <header className="w-full bg-[#2B2A80] px-6 py-4 text-white sm:px-8">
        <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-2">
          <span className="text-xl font-bold tracking-tight">MarineMart</span>
          <a
            href="mailto:support@marinemart.com"
            className="text-xs font-medium text-white/95 hover:underline sm:text-sm"
          >
            Need help? support@marinemart.com
          </a>
        </div>
      </header>

      {currentStep === 'dashboard' ? (
        renderDashboard()
      ) : (
        <div className="mx-auto max-w-[1160px] px-4 py-8 sm:px-6">
          {/* 3-Step Horizontal Stepper */}
          <nav aria-label="Onboarding progress" className="mx-auto mb-8 flex max-w-[700px] items-start justify-between">
            {steps.map((step, index) => {
              const isCompleted = index < activeStep;
              const isActive = index === activeStep;
              return (
                <React.Fragment key={step.key}>
                  <div className="flex w-28 flex-col items-center sm:w-32">
                    <div
                      className={`flex h-9 w-9 items-center justify-center rounded-full text-sm font-bold transition-colors ${
                        isCompleted
                          ? 'bg-[#0D7A6F] text-white'
                          : isActive
                            ? 'bg-[#2B2A80] text-white'
                            : 'border border-gray-300 bg-white text-gray-500'
                      }`}
                    >
                      {isCompleted ? <Check className="h-4 w-4" strokeWidth={2.75} /> : index + 1}
                    </div>
                    <span
                      className={`mt-2 whitespace-nowrap text-xs font-semibold ${
                        isActive
                          ? 'text-gray-900'
                          : isCompleted
                            ? 'text-gray-800'
                            : 'text-gray-500'
                      }`}
                    >
                      {step.label}
                    </span>
                  </div>
                  {index < steps.length - 1 && (
                    <div
                      className={`mx-3 mt-[18px] h-0.5 flex-1 transition-colors ${
                        index < activeStep ? 'bg-[#0D7A6F]' : 'bg-gray-300'
                      }`}
                    />
                  )}
                </React.Fragment>
              );
            })}
          </nav>

          {/* Main Card + Profile Strength Sidebar */}
          <div className="flex flex-col items-start gap-6 lg:flex-row">
            {/* Left Form Card */}
            <div className="w-full flex-1 rounded-2xl bg-white p-6 shadow-sm ring-1 ring-gray-100 sm:p-8">
              {currentStep === 'basic' && (
                <form onSubmit={handleBasicSubmit}>
                  <h1 className="text-2xl font-bold text-gray-900">Create your business listing</h1>
                  <p className="mt-1 text-sm text-gray-500">Tell us the basics. It takes about 2 minutes.</p>

                  <div className="mt-6 grid grid-cols-1 gap-x-4 gap-y-5 sm:grid-cols-2">
                    <div>
                      <label htmlFor="displayName" className={labelClass}>
                        Business Name / Display Name <span className="text-red-500">*</span>
                      </label>
                      <input
                        id="displayName"
                        name="displayName"
                        type="text"
                        required
                        value={displayName}
                        onChange={(e) => setDisplayName(e.target.value)}
                        placeholder="Name shown on your listing"
                        className={fieldClass}
                      />
                    </div>

                    <div>
                      <label htmlFor="companyName" className={labelClass}>
                        Company Name / Billing Name <span className="text-red-500">*</span>
                      </label>
                      <input
                        id="companyName"
                        name="companyName"
                        type="text"
                        required
                        value={companyName}
                        onChange={(e) => setCompanyName(e.target.value)}
                        placeholder="Registered company name"
                        className={fieldClass}
                      />
                      <p className="mt-1.5 text-[11px] text-gray-500">Invoices use this name</p>
                    </div>

                    <div>
                      <label htmlFor="businessType" className={labelClass}>
                        Business Type <span className="text-red-500">*</span>
                      </label>
                      <div className="relative mt-1.5">
                        <select
                          id="businessType"
                          name="businessType"
                          required
                          value={businessType}
                          onChange={(e) => setBusinessType(e.target.value)}
                          className={selectClass}
                        >
                          <option value="">Select type</option>
                          {businessTypes.map((type) => (
                            <option key={type} value={type}>
                              {type}
                            </option>
                          ))}
                        </select>
                        <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-500" />
                      </div>
                      {businessType === 'Other' && (
                        <input
                          id="customBusinessType"
                          name="customBusinessType"
                          type="text"
                          required
                          value={customBusinessType}
                          onChange={(e) => setCustomBusinessType(e.target.value)}
                          placeholder="Enter your business type"
                          className={`${fieldClass} mt-2`}
                        />
                      )}
                    </div>

                    <div>
                      <label htmlFor="contactPerson" className={labelClass}>
                        Contact Person <span className="text-red-500">*</span>
                      </label>
                      <input
                        id="contactPerson"
                        name="contactPerson"
                        type="text"
                        required
                        value={contactPerson}
                        onChange={(e) => setContactPerson(e.target.value)}
                        placeholder="Full name"
                        className={fieldClass}
                      />
                    </div>

                    <div>
                      <label htmlFor="country" className={labelClass}>
                        Country <span className="text-red-500">*</span>
                      </label>
                      <div className="relative mt-1.5">
                        <select
                          id="country"
                          name="country"
                          required
                          value={country}
                          onChange={(e) => setCountry(e.target.value)}
                          className={selectClass}
                        >
                          <option value="">Select country</option>
                          {defaultCountries.map(([name, code]) => (
                            <option key={code} value={code}>
                              {name}
                            </option>
                          ))}
                        </select>
                        <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-500" />
                      </div>
                    </div>

                    <div>
                      <label htmlFor="cityPort" className={labelClass}>
                        City / Port <span className="text-red-500">*</span>
                      </label>
                      <PortPicker id="cityPort" value={cityPort} onChange={setCityPort} />
                      {cityPort === 'Other' && (
                        <input
                          id="customCityPort"
                          name="customCityPort"
                          type="text"
                          required
                          value={customCityPort}
                          onChange={(e) => setCustomCityPort(e.target.value)}
                          placeholder="Enter city or port"
                          className={`${fieldClass} mt-2`}
                        />
                      )}
                    </div>

                    <div className="sm:col-span-2">
                      <label htmlFor="address" className={labelClass}>
                        Complete Address <span className="text-red-500">*</span>
                      </label>
                      <input
                        id="address"
                        name="address"
                        type="text"
                        required
                        value={address}
                        onChange={(e) => setAddress(e.target.value)}
                        placeholder="Street, area, postal code"
                        className={fieldClass}
                      />
                    </div>

                    <div>
                      <label htmlFor="mobile" className={labelClass}>
                        Mobile Number <span className="text-red-500">*</span>
                      </label>
                      <div className="mt-1.5 flex gap-2">
                        <div className="relative w-[108px] shrink-0">
                          <select
                            id="dialCode"
                            name="dialCode"
                            aria-label="Country calling code"
                            value={dialCode}
                            onChange={(e) => setDialCode(e.target.value)}
                            className="h-11 w-full cursor-pointer appearance-none rounded-lg border border-gray-300 bg-white pl-2.5 pr-7 text-sm text-gray-800 outline-none focus:border-[#0D7A6F] focus:ring-1 focus:ring-[#0D7A6F]"
                          >
                            {defaultCountries.map(([, code, dial]) => (
                              <option key={code} value={code}>
                                {code.toUpperCase()} +{dial}
                              </option>
                            ))}
                          </select>
                          <ChevronDown className="pointer-events-none absolute right-2 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-gray-500" />
                        </div>
                        <input
                          id="mobile"
                          name="mobile"
                          type="tel"
                          required
                          value={mobile}
                          onChange={(e) => setMobile(e.target.value)}
                          placeholder="Mobile number"
                          className="h-11 min-w-0 flex-1 rounded-lg border border-gray-300 bg-white px-3.5 text-sm text-gray-900 placeholder:text-gray-400 outline-none transition-colors focus:border-[#0D7A6F] focus:ring-1 focus:ring-[#0D7A6F]"
                        />
                      </div>
                    </div>

                    <div>
                      <label htmlFor="email" className={labelClass}>
                        Email <span className="text-red-500">*</span>
                      </label>
                      <input
                        id="email"
                        name="email"
                        type="email"
                        required
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="name@company.com"
                        className={fieldClass}
                      />
                    </div>
                  </div>

                  <div className="mt-7 flex items-center justify-between">
                    <span className="text-xs font-medium text-gray-500">Step 1 of 3</span>
                    <button
                      type="submit"
                      className="inline-flex h-11 items-center gap-2 rounded-lg bg-[#0D7A6F] px-7 text-sm font-semibold text-white transition-colors hover:bg-[#0B665D]"
                    >
                      Continue
                      <ArrowRight className="h-4 w-4" />
                    </button>
                  </div>
                </form>
              )}

              {currentStep === 'profile' && (
                <form onSubmit={handleProfileSubmit}>
                  <h1 className="text-2xl font-bold text-gray-900">Tell buyers about your business</h1>
                  <p className="mt-1 text-sm text-gray-500">The more you share, the more buyers trust you.</p>

                  {stepError && (
                    <div className="mt-4 flex items-center gap-2 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700">
                      <AlertCircle className="h-4 w-4 shrink-0" />
                      <span>{stepError}</span>
                    </div>
                  )}

                  <div className="mt-6 grid grid-cols-1 gap-x-4 gap-y-5 sm:grid-cols-2">
                    <div>
                      <label htmlFor="marineCategory" className={labelClass}>
                        Marine Category <span className="text-red-500">*</span>
                      </label>
                      <div className="relative mt-1.5">
                        <select
                          id="marineCategory"
                          name="marineCategory"
                          required
                          value={category}
                          onChange={(e) => setCategory(e.target.value)}
                          className={selectClass}
                        >
                          <option value="">Select main category</option>
                          {marineCategories.map((item) => (
                            <option key={item.name} value={item.name}>
                              {item.name}
                            </option>
                          ))}
                        </select>
                        <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-500" />
                      </div>
                    </div>

                    <div>
                      <label htmlFor="yearStarted" className={labelClass}>
                        Year Started <span className="text-red-500">*</span>
                      </label>
                      <div className="relative mt-1.5">
                        <select
                          id="yearStarted"
                          name="yearStarted"
                          required
                          value={yearStarted}
                          onChange={(e) => setYearStarted(e.target.value)}
                          className={selectClass}
                        >
                          <option value="">Select year</option>
                          {yearOptions.map((year) => (
                            <option key={year} value={year}>
                              {year}
                            </option>
                          ))}
                        </select>
                        <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-500" />
                      </div>
                    </div>

                    <div className="sm:col-span-2">
                      <label htmlFor="servicesOffered" className={labelClass}>
                        Products / Services Offered <span className="text-red-500">*</span>
                      </label>
                      <div className="relative mt-1.5">
                        <select
                          id="servicesOffered"
                          name="servicesOffered"
                          value=""
                          onChange={(e) => handleAddService(e.target.value)}
                          className={selectClass}
                        >
                          <option value="">Add all your products and services</option>
                          {availableServices
                            .filter((item) => !offeredServices.includes(item))
                            .map((item) => (
                              <option key={item} value={item}>
                                {item}
                              </option>
                            ))}
                        </select>
                        <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-500" />
                      </div>
                      {offeredServices.length > 0 && (
                        <div className="mt-2 flex flex-wrap gap-2">
                          {offeredServices.map((item) => (
                            <span
                              key={item}
                              className="inline-flex items-center gap-1 rounded-full border border-[#A3D4CE] bg-[#E6F4F2] px-3 py-1 text-xs font-medium text-[#0D7A6F]"
                            >
                              {item}
                              <button
                                type="button"
                                aria-label={`Remove ${item}`}
                                onClick={() => setOfferedServices((prev) => prev.filter((s) => s !== item))}
                                className="hover:text-[#084C45]"
                              >
                                <X className="h-3 w-3" />
                              </button>
                            </span>
                          ))}
                        </div>
                      )}
                    </div>

                    <div>
                      <label htmlFor="servedRegions" className={labelClass}>
                        Ports / Regions Served
                      </label>
                      <PortPicker id="servedRegions" selected={servedRegions} onChange={handleAddRegion} />
                      {servedRegions.length > 0 && (
                        <div className="mt-2 flex flex-wrap gap-1.5">
                          {servedRegions.map((item) => (
                            <span
                              key={item}
                              className="inline-flex items-center gap-1 rounded-full border border-gray-300 bg-gray-50 px-2.5 py-0.5 text-[11px] font-medium text-gray-700"
                            >
                              {item}
                              <button
                                type="button"
                                aria-label={`Remove ${item}`}
                                onClick={() => setServedRegions((prev) => prev.filter((r) => r !== item))}
                                className="hover:text-gray-900"
                              >
                                <X className="h-3 w-3" />
                              </button>
                            </span>
                          ))}
                        </div>
                      )}
                    </div>

                    <div>
                      <label htmlFor="taxId" className={labelClass}>
                        GST / VAT / Tax ID
                      </label>
                      <input
                        id="taxId"
                        name="taxId"
                        type="text"
                        value={taxId}
                        onChange={(e) => setTaxId(e.target.value)}
                        placeholder="Enter tax or registration number"
                        className={fieldClass}
                      />
                      <p className="mt-1.5 text-[11px] text-gray-500">Optional. Adds a verified badge.</p>
                    </div>

                    <div className="sm:col-span-2">
                      <label htmlFor="aboutBusiness" className={labelClass}>
                        About Your Business <span className="text-red-500">*</span>
                      </label>
                      <textarea
                        id="aboutBusiness"
                        name="aboutBusiness"
                        required
                        rows={3}
                        value={about}
                        onChange={(e) => setAbout(e.target.value)}
                        placeholder="Highlight your main strengths, products and services"
                        className="mt-1.5 w-full resize-y rounded-lg border border-gray-300 bg-white px-3.5 py-2.5 text-sm text-gray-900 placeholder:text-gray-400 outline-none transition-colors focus:border-[#0D7A6F] focus:ring-1 focus:ring-[#0D7A6F]"
                      />
                    </div>

                    <fieldset className="min-w-0 sm:col-span-2">
                      <legend className={labelClass}>Certifications</legend>
                      {certs.map((cert) => (
                        <input key={cert} type="hidden" name="certifications" value={cert} />
                      ))}
                      <div className="mt-2 flex flex-wrap gap-2">
                        {certificationOptions.map((cert) => {
                          const active = cert === 'Other' ? showOtherCert : certs.includes(cert);
                          return (
                            <button
                              key={cert}
                              type="button"
                              aria-pressed={active}
                              aria-expanded={cert === 'Other' ? showOtherCert : undefined}
                              onClick={() => toggleCert(cert)}
                              className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-medium transition-colors ${
                                active
                                  ? 'border-[#A3D4CE] bg-[#E6F4F2] text-[#0D7A6F]'
                                  : 'border-gray-300 bg-white text-gray-600 hover:border-gray-400'
                              }`}
                            >
                              {active ? <Check className="h-3.5 w-3.5" /> : <Plus className="h-3.5 w-3.5" />}
                              {cert}
                            </button>
                          );
                        })}
                      </div>
                      {showOtherCert && (
                        <div className="mt-1 max-w-md">
                          <div className="flex items-end gap-2">
                            <input
                              ref={certInputRef}
                              id="otherCert"
                              type="text"
                              aria-label="Certification name"
                              aria-describedby="certificationHint"
                              aria-invalid={Boolean(certError)}
                              value={otherCert}
                              onChange={(e) => setOtherCert(e.target.value)}
                              onKeyDown={(e) => {
                                if (e.key !== 'Enter' || e.nativeEvent.isComposing) return;
                                e.preventDefault();
                                addCertification();
                              }}
                              placeholder="e.g. ISO 14001"
                              className={`${fieldClass} min-w-0`}
                            />
                            <button
                              type="button"
                              aria-label="Add certification"
                              disabled={!certName || Boolean(certError)}
                              onClick={() => {
                                addCertification();
                                certInputRef.current?.focus();
                              }}
                              className="inline-flex h-11 shrink-0 items-center gap-1 rounded-lg bg-[#0D7A6F] px-4 text-sm font-semibold text-white hover:bg-[#0B665D] disabled:cursor-not-allowed disabled:opacity-50"
                            >
                              <Plus className="h-4 w-4" />
                              Add
                            </button>
                          </div>
                          <p id="certificationHint" role="status" className={`mt-1.5 text-xs ${certError ? 'text-red-600' : 'text-gray-500'}`}>
                            {certError || 'Add one certification at a time using Add or Enter.'}
                          </p>
                        </div>
                      )}
                      <div aria-live="polite" className="mt-2 flex flex-wrap gap-2 empty:hidden">
                        {customCerts.map((cert) => (
                          <span
                            key={cert}
                            className="inline-flex max-w-full items-center gap-1 rounded-full border border-[#A3D4CE] bg-[#E6F4F2] py-1 pl-3 pr-1 text-xs font-medium text-[#0D7A6F]"
                          >
                            <span className="min-w-0 break-words">{cert}</span>
                            <button
                              type="button"
                              aria-label={`Remove ${cert}`}
                              onClick={() => toggleCert(cert)}
                              className="shrink-0 rounded-full p-1 hover:bg-[#CDE8E5]"
                            >
                              <X className="h-3.5 w-3.5" />
                            </button>
                          </span>
                        ))}
                      </div>
                    </fieldset>

                    <div className="sm:col-span-2">
                      <div className="rounded-lg border border-gray-200 px-4 py-3">
                        <button
                          type="button"
                          onClick={() => setShowMoreDetails((prev) => !prev)}
                          aria-expanded={showMoreDetails}
                          className="flex w-full items-center gap-1 text-left text-xs"
                        >
                          <span className="font-bold text-[#2B2A80]">
                            {showMoreDetails ? '− Hide more details' : '+ More details'}
                          </span>
                          <span className="text-gray-500">(optional: website, social links, working hours, offers)</span>
                        </button>
                        {showMoreDetails && (
                          <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
                            <div>
                              <label htmlFor="website" className={labelClass}>
                                Website
                              </label>
                              <input
                                id="website"
                                name="website"
                                type="url"
                                value={website}
                                onChange={(e) => setWebsite(e.target.value)}
                                placeholder="https://example.com"
                                className={fieldClass}
                              />
                            </div>
                            <div>
                              <label htmlFor="socialLinks" className={labelClass}>
                                Social Links
                              </label>
                              <input
                                id="socialLinks"
                                name="socialLinks"
                                type="text"
                                value={socialLinks}
                                onChange={(e) => setSocialLinks(e.target.value)}
                                placeholder="LinkedIn, X, Instagram URL"
                                className={fieldClass}
                              />
                            </div>
                            <div>
                              <label htmlFor="workingHours" className={labelClass}>
                                Working Hours
                              </label>
                              <input
                                id="workingHours"
                                name="workingHours"
                                type="text"
                                value={workingHours}
                                onChange={(e) => setWorkingHours(e.target.value)}
                                placeholder="e.g. Mon–Sat, 9:00 AM – 6:00 PM"
                                className={fieldClass}
                              />
                            </div>
                            <div>
                              <label htmlFor="offers" className={labelClass}>
                                Offers
                              </label>
                              <input
                                id="offers"
                                name="offers"
                                type="text"
                                value={offers}
                                onChange={(e) => setOffers(e.target.value)}
                                placeholder="Bulk discounts or promotions"
                                className={fieldClass}
                              />
                            </div>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="mt-7 flex items-center justify-between gap-3">
                    <button
                      type="button"
                      onClick={() => {
                        setStepError(null);
                        setCurrentStep('basic');
                      }}
                      className="inline-flex h-11 items-center gap-2 rounded-lg border border-[#2B2A80]/60 bg-white px-7 text-sm font-semibold text-[#2B2A80] transition-colors hover:bg-[#EEF0FA]"
                    >
                      <ArrowLeft className="h-4 w-4" />
                      Back
                    </button>
                    <button
                      type="submit"
                      className="inline-flex h-11 items-center gap-2 rounded-lg bg-[#0D7A6F] px-7 text-sm font-semibold text-white transition-colors hover:bg-[#0B665D]"
                    >
                      Continue
                      <ArrowRight className="h-4 w-4" />
                    </button>
                  </div>
                </form>
              )}

              {currentStep === 'photos' && (
                <div>
                  <h1 className="text-2xl font-bold text-gray-900">Add your products and services</h1>
                  <p className="mt-1 text-sm text-gray-500">Add at least 3 listings with clear photos.</p>

                  {photoError && (
                    <div className="mt-4 flex items-center gap-2.5 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700">
                      <AlertCircle className="h-4 w-4 shrink-0" />
                      <span className="flex-1">{photoError}</span>
                      <button
                        type="button"
                        aria-label="Dismiss error"
                        onClick={() => setPhotoError(null)}
                        className="text-red-500 hover:text-red-700"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    </div>
                  )}

                  <div className="mt-6 grid grid-cols-1 items-start gap-4 sm:grid-cols-2 lg:grid-cols-3">
                    {products.map((product, index) => (
                      <div
                        key={product.id}
                        className="relative flex flex-col rounded-xl border border-gray-200 bg-white p-3"
                      >
                        {index >= 3 && (
                          <button
                            type="button"
                            aria-label={`Remove listing ${index + 1}`}
                            onClick={() => removeProductCard(product.id)}
                            className="absolute -right-2 -top-2 z-10 rounded-full border border-gray-200 bg-white p-1 text-gray-500 shadow-sm hover:bg-red-50 hover:text-red-600"
                          >
                            <X className="h-3.5 w-3.5" />
                          </button>
                        )}

                        <input
                          type="file"
                          ref={(el) => {
                            fileInputRefs.current[product.id] = el;
                          }}
                          onChange={(e) => handleFileSelect(product.id, e)}
                          accept="image/jpeg,image/png"
                          className="hidden"
                          aria-label={`Upload photo for listing ${index + 1}`}
                          id={`file-input-${product.id}`}
                        />

                        <div
                          onClick={() => triggerFileInput(product.id)}
                          role="button"
                          tabIndex={0}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter' || e.key === ' ') {
                              e.preventDefault();
                              triggerFileInput(product.id);
                            }
                          }}
                          className="group relative flex h-[170px] w-full cursor-pointer items-center justify-center overflow-hidden rounded-lg border border-dashed border-gray-300 bg-white transition-colors hover:border-[#2B2A80]"
                        >
                          {product.hasPhoto && product.photoUrl ? (
                            <>
                              <img
                                src={product.photoUrl}
                                alt={product.name || `Listing ${index + 1}`}
                                className="h-full w-full object-contain p-2"
                              />
                              <button
                                type="button"
                                onClick={(e) => removePhoto(product.id, e)}
                                aria-label="Remove photo"
                                className="absolute right-2 top-2 rounded-full bg-red-500 p-1 text-white opacity-0 transition-opacity hover:bg-red-600 group-hover:opacity-100"
                              >
                                <X className="h-3.5 w-3.5" />
                              </button>
                            </>
                          ) : (
                            <div className="flex flex-col items-center gap-1.5 px-3 text-center">
                              <Camera className="h-7 w-7 text-gray-500" strokeWidth={1.6} />
                              <span className="text-xs font-medium text-gray-700">Click to add photo</span>
                              <span className="text-[11px] text-gray-400">JPG, PNG up to 5MB</span>
                            </div>
                          )}
                        </div>

                        <input
                          id={`product-name-${product.id}`}
                          name={`product-name-${index + 1}`}
                          type="text"
                          value={product.name}
                          onChange={(e) => updateProductName(product.id, e.target.value)}
                          placeholder={`Product / service ${index + 1} name`}
                          className="mt-3 h-10 w-full rounded-lg border border-gray-300 bg-white px-3 text-xs text-gray-900 placeholder:text-gray-400 outline-none focus:border-[#0D7A6F] focus:ring-1 focus:ring-[#0D7A6F]"
                        />

                        {editingDescription === product.id ? (
                          <div className="mt-2.5 space-y-2">
                            <textarea
                              id={`product-desc-${product.id}`}
                              name={`product-desc-${index + 1}`}
                              rows={3}
                              value={tempDescription}
                              onChange={(e) => setTempDescription(e.target.value)}
                              placeholder="Enter product or service description"
                              className="w-full resize-none rounded-lg border border-gray-300 px-2.5 py-2 text-xs text-gray-900 outline-none focus:border-[#0D7A6F] focus:ring-1 focus:ring-[#0D7A6F]"
                              autoFocus
                            />
                            <div className="flex gap-2">
                              <button
                                type="button"
                                onClick={() => saveDescription(product.id)}
                                className="flex-1 rounded-md bg-[#0D7A6F] py-1.5 text-xs font-semibold text-white hover:bg-[#0B665D]"
                              >
                                Save
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  setEditingDescription(null);
                                  setTempDescription('');
                                }}
                                className="flex-1 rounded-md bg-gray-100 py-1.5 text-xs font-semibold text-gray-700 hover:bg-gray-200"
                              >
                                Cancel
                              </button>
                            </div>
                          </div>
                        ) : product.description ? (
                          <button
                            type="button"
                            onClick={() => startEditingDescription(product)}
                            className="mt-2.5 flex w-full items-center justify-between gap-2 rounded-lg bg-[#EEF0FA] px-3 py-2 text-left text-xs font-semibold text-[#2B2A80] transition-colors hover:bg-[#E2E6F6]"
                          >
                            <span className="truncate">{product.description}</span>
                            <Edit2 className="h-3 w-3 shrink-0" />
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => startEditingDescription(product)}
                            className="mt-2.5 w-full rounded-lg bg-[#EEF0FA] py-2 text-xs font-semibold text-[#2B2A80] transition-colors hover:bg-[#E2E6F6]"
                          >
                            + Add description
                          </button>
                        )}
                      </div>
                    ))}
                  </div>

                  <button
                    type="button"
                    onClick={() => setProducts((prev) => [...prev, createProduct()])}
                    className="mt-5 inline-flex items-center gap-1 text-xs font-bold text-[#2B2A80] hover:underline"
                  >
                    + Add another product or service
                  </button>

                  <div className="mt-6 flex items-center justify-between gap-3">
                    <button
                      type="button"
                      onClick={() => {
                        setPhotoError(null);
                        setCurrentStep('profile');
                      }}
                      className="inline-flex h-11 items-center gap-2 rounded-lg border border-[#2B2A80]/60 bg-white px-7 text-sm font-semibold text-[#2B2A80] transition-colors hover:bg-[#EEF0FA]"
                    >
                      <ArrowLeft className="h-4 w-4" />
                      Back
                    </button>
                    <button
                      type="button"
                      onClick={handleFinish}
                      className="inline-flex h-11 items-center justify-center rounded-lg bg-[#0D7A6F] px-7 text-sm font-semibold text-white transition-colors hover:bg-[#0B665D]"
                    >
                      Finish and go to Dashboard
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Right Sidebar: Profile Strength */}
            <aside className="w-full shrink-0 rounded-2xl bg-white p-6 shadow-sm ring-1 ring-gray-100 lg:w-[290px]">
              <h2 className="text-base font-bold text-gray-900">Profile strength: {profileStrength}%</h2>

              <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-gray-200">
                <div
                  className="h-full rounded-full bg-[#0D7A6F] transition-all duration-300"
                  style={{ width: `${profileStrength}%` }}
                />
              </div>

              <ul className="mt-5 space-y-3">
                {checklist.map((item) => (
                  <li key={item.label} className="flex items-center gap-2.5 text-sm">
                    {item.done ? (
                      <Check className="h-4 w-4 shrink-0 text-[#0D7A6F]" strokeWidth={2.5} />
                    ) : (
                      <span className="h-3 w-3 shrink-0 rounded-full border border-gray-400" />
                    )}
                    <span className={item.done ? 'font-medium text-gray-800' : 'text-gray-500'}>
                      {item.label}
                    </span>
                  </li>
                ))}
              </ul>

              <hr className="my-5 border-gray-100" />

              <p className="text-xs leading-relaxed text-gray-500">
                Complete profiles get higher listing priority and more buyer enquiries.
              </p>
            </aside>
          </div>
        </div>
      )}
    </div>
  );
}
