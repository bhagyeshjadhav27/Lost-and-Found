import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { ArrowLeft, ImagePlus, Trash2 } from 'lucide-react';
import { usePortal } from '../context/PortalContext';
import {
  BUILDING_PICKUP_MAP,
  CAMPUS_BUILDINGS,
  ITEM_CATEGORIES,
} from '../data/sampleItems';
import { CampusBuilding, ItemCategory, ReportType } from '../types/portal';

interface FormErrors {
  title?: string;
  locationDetail?: string;
  dateEvent?: string;
  description?: string;
  reporterName?: string;
  reporterEmail?: string;
  image?: string;
}

export const ReportPage: React.FC = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const { addReport } = usePortal();

  const initialType: ReportType =
    searchParams.get('type') === 'found' ? 'found' : 'lost';

  const [reportType, setReportType] = useState<ReportType>(initialType);
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<ItemCategory>('Electronics');
  const [building, setBuilding] = useState<CampusBuilding>('Main Library');
  const [locationDetail, setLocationDetail] = useState('');
  const [dateEvent, setDateEvent] = useState(() =>
    new Date().toISOString().slice(0, 10)
  );
  const [description, setDescription] = useState('');
  const [distinguishingFeatures, setDistinguishingFeatures] = useState('');
  const [reporterName, setReporterName] = useState('');
  const [reporterEmail, setReporterEmail] = useState('');
  const [imageUrl, setImageUrl] = useState<string | undefined>(undefined);
  const [errors, setErrors] = useState<FormErrors>({});

  useEffect(() => {
    const paramType = searchParams.get('type');
    if (paramType === 'found' || paramType === 'lost') {
      setReportType(paramType);
    }
  }, [searchParams]);

  const handleTypeSwitch = (nextType: ReportType) => {
    setReportType(nextType);
    setSearchParams({ type: nextType });
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      setErrors((prev) => ({
        ...prev,
        image: 'Please select a valid image file (PNG, JPG, or WebP).',
      }));
      return;
    }

    if (file.size > 900 * 1024) {
      setErrors((prev) => ({
        ...prev,
        image: 'Please choose an image smaller than 900 KB for local browser storage.',
      }));
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setImageUrl(reader.result);
        setErrors((prev) => ({ ...prev, image: undefined }));
      }
    };
    reader.readAsDataURL(file);
  };

  const validate = (): boolean => {
    const nextErrors: FormErrors = {};
    if (title.trim().length < 3) {
      nextErrors.title = 'Enter a short, clear item name (at least 3 characters).';
    }
    if (locationDetail.trim().length < 3) {
      nextErrors.locationDetail = 'Specify the room, floor, or nearby landmark.';
    }
    if (!dateEvent) {
      nextErrors.dateEvent = 'Select the date the item was lost or found.';
    }
    if (description.trim().length < 10) {
      nextErrors.description = 'Provide at least 10 characters describing the item.';
    }
    if (reporterName.trim().length < 2) {
      nextErrors.reporterName = 'Enter your full name.';
    }
    const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailPattern.test(reporterEmail.trim())) {
      nextErrors.reporterEmail = 'Enter a valid campus or personal email address.';
    }

    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;

    const created = addReport({
      type: reportType,
      title,
      category,
      building,
      locationDetail,
      dateEvent,
      description,
      distinguishingFeatures,
      reporterName,
      reporterEmail,
      imageUrl,
    });

    navigate(`/items/${created.id}?created=1`);
  };

  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6 lg:px-8">
      <Link
        to="/browse"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-[#44474E] dark:text-[#C4C6CF] hover:text-[#1960A3] dark:hover:text-[#B0C7F7]"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        <span>Back to Directory</span>
      </Link>

      <div className="mt-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-3xl font-bold tracking-tight text-[#00183A] dark:text-[#E3E2E6]">
            {reportType === 'lost' ? 'Report a Lost Item' : 'Log a Found Item'}
          </h1>
          <p className="mt-1.5 text-sm text-[#44474E] dark:text-[#C4C6CF]">
            {reportType === 'lost'
              ? 'Provide clear details so campus staff and fellow students can help return your belonging.'
              : 'Log an item you discovered on campus and route it to the nearest verification desk.'}
          </p>
        </div>

        <div
          role="tablist"
          aria-label="Report type"
          className="inline-flex items-center gap-1 rounded-lg border border-[#C4C6CF]/80 dark:border-[#2C384F] bg-[#E8EEF7] dark:bg-[#161D2A] p-1 self-start sm:self-auto"
        >
          <button
            type="button"
            role="tab"
            aria-selected={reportType === 'lost'}
            onClick={() => handleTypeSwitch('lost')}
            className={`rounded-md px-3.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
              reportType === 'lost'
                ? 'bg-[#FFFFFF] dark:bg-[#232D40] text-[#BA1A1A] dark:text-[#FFB4AB]'
                : 'text-[#44474E] dark:text-[#C4C6CF]'
            }`}
          >
            Lost Item
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={reportType === 'found'}
            onClick={() => handleTypeSwitch('found')}
            className={`rounded-md px-3.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
              reportType === 'found'
                ? 'bg-[#FFFFFF] dark:bg-[#232D40] text-[#1960A3] dark:text-[#A2C9FF]'
                : 'text-[#44474E] dark:text-[#C4C6CF]'
            }`}
          >
            Found Item
          </button>
        </div>
      </div>

      <form
        onSubmit={handleSubmit}
        noValidate
        className="mt-8 rounded-xl border border-[#C4C6CF]/80 dark:border-[#2C384F] bg-[#FFFFFF] dark:bg-[#161D2A] p-6 sm:p-8 space-y-6"
      >
        {/* Item Basics */}
        <div className="space-y-5">
          <h2 className="font-display text-lg font-semibold text-[#1B1B1E] dark:text-[#E3E2E6]">
            01. Item Details
          </h2>

          <div>
            <label
              htmlFor="item-title"
              className="block text-sm font-semibold text-[#1B1B1E] dark:text-[#E3E2E6]"
            >
              Item Name <span className="text-[#BA1A1A] dark:text-[#FFB4AB]">*</span>
            </label>
            <input
              id="item-title"
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., Silver MacBook Air Charger, Navy Backpack, Student ID"
              className="mt-1.5 w-full rounded-lg border border-[#C4C6CF] dark:border-[#2C384F] bg-[#F5F7FB] dark:bg-[#0F141D] px-3.5 py-2.5 text-sm text-[#1B1B1E] dark:text-[#E3E2E6] placeholder-[#74777F] dark:placeholder-[#8E9099] focus:border-[#1960A3] dark:focus:border-[#B0C7F7] focus:outline-none"
            />
            {errors.title && (
              <p className="mt-1.5 text-xs font-medium text-[#BA1A1A] dark:text-[#FFB4AB]">
                {errors.title}
              </p>
            )}
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="item-category"
                className="block text-sm font-semibold text-[#1B1B1E] dark:text-[#E3E2E6]"
              >
                Category
              </label>
              <select
                id="item-category"
                value={category}
                onChange={(e) => setCategory(e.target.value as ItemCategory)}
                className="mt-1.5 w-full rounded-lg border border-[#C4C6CF] dark:border-[#2C384F] bg-[#F5F7FB] dark:bg-[#0F141D] px-3.5 py-2.5 text-sm text-[#1B1B1E] dark:text-[#E3E2E6] focus:border-[#1960A3] dark:focus:border-[#B0C7F7] focus:outline-none"
              >
                {ITEM_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="item-date"
                className="block text-sm font-semibold text-[#1B1B1E] dark:text-[#E3E2E6]"
              >
                {reportType === 'lost' ? 'Date Lost' : 'Date Found'}{' '}
                <span className="text-[#BA1A1A] dark:text-[#FFB4AB]">*</span>
              </label>
              <input
                id="item-date"
                type="date"
                value={dateEvent}
                onChange={(e) => setDateEvent(e.target.value)}
                className="mt-1.5 w-full rounded-lg border border-[#C4C6CF] dark:border-[#2C384F] bg-[#F5F7FB] dark:bg-[#0F141D] px-3.5 py-2.5 text-sm font-mono tabular-nums text-[#1B1B1E] dark:text-[#E3E2E6] focus:border-[#1960A3] dark:focus:border-[#B0C7F7] focus:outline-none"
              />
              {errors.dateEvent && (
                <p className="mt-1.5 text-xs font-medium text-[#BA1A1A] dark:text-[#FFB4AB]">
                  {errors.dateEvent}
                </p>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="item-building"
                className="block text-sm font-semibold text-[#1B1B1E] dark:text-[#E3E2E6]"
              >
                Campus Building
              </label>
              <select
                id="item-building"
                value={building}
                onChange={(e) => setBuilding(e.target.value as CampusBuilding)}
                className="mt-1.5 w-full rounded-lg border border-[#C4C6CF] dark:border-[#2C384F] bg-[#F5F7FB] dark:bg-[#0F141D] px-3.5 py-2.5 text-sm text-[#1B1B1E] dark:text-[#E3E2E6] focus:border-[#1960A3] dark:focus:border-[#B0C7F7] focus:outline-none"
              >
                {CAMPUS_BUILDINGS.map((b) => (
                  <option key={b} value={b}>
                    {b}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="item-location-detail"
                className="block text-sm font-semibold text-[#1B1B1E] dark:text-[#E3E2E6]"
              >
                Specific Area / Room{' '}
                <span className="text-[#BA1A1A] dark:text-[#FFB4AB]">*</span>
              </label>
              <input
                id="item-location-detail"
                type="text"
                value={locationDetail}
                onChange={(e) => setLocationDetail(e.target.value)}
                placeholder="e.g., 2nd Floor Quiet Carrel #8"
                className="mt-1.5 w-full rounded-lg border border-[#C4C6CF] dark:border-[#2C384F] bg-[#F5F7FB] dark:bg-[#0F141D] px-3.5 py-2.5 text-sm text-[#1B1B1E] dark:text-[#E3E2E6] placeholder-[#74777F] dark:placeholder-[#8E9099] focus:border-[#1960A3] dark:focus:border-[#B0C7F7] focus:outline-none"
              />
              {errors.locationDetail && (
                <p className="mt-1.5 text-xs font-medium text-[#BA1A1A] dark:text-[#FFB4AB]">
                  {errors.locationDetail}
                </p>
              )}
            </div>
          </div>

          <p className="text-xs text-[#44474E] dark:text-[#C4C6CF]">
            Assigned Campus Recovery Desk:{' '}
            <span className="font-semibold text-[#1B1B1E] dark:text-[#E3E2E6]">
              {BUILDING_PICKUP_MAP[building]}
            </span>
          </p>

          <div>
            <label
              htmlFor="item-description"
              className="block text-sm font-semibold text-[#1B1B1E] dark:text-[#E3E2E6]"
            >
              Description <span className="text-[#BA1A1A] dark:text-[#FFB4AB]">*</span>
            </label>
            <textarea
              id="item-description"
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Describe color, brand, size, and context of where it was lost or found..."
              className="mt-1.5 w-full rounded-lg border border-[#C4C6CF] dark:border-[#2C384F] bg-[#F5F7FB] dark:bg-[#0F141D] px-3.5 py-2.5 text-sm text-[#1B1B1E] dark:text-[#E3E2E6] placeholder-[#74777F] dark:placeholder-[#8E9099] focus:border-[#1960A3] dark:focus:border-[#B0C7F7] focus:outline-none"
            />
            {errors.description && (
              <p className="mt-1.5 text-xs font-medium text-[#BA1A1A] dark:text-[#FFB4AB]">
                {errors.description}
              </p>
            )}
          </div>

          <div>
            <label
              htmlFor="item-features"
              className="block text-sm font-semibold text-[#1B1B1E] dark:text-[#E3E2E6]"
            >
              Distinguishing Features (Optional)
            </label>
            <input
              id="item-features"
              type="text"
              value={distinguishingFeatures}
              onChange={(e) => setDistinguishingFeatures(e.target.value)}
              placeholder="e.g., Scratch on lid, keychain charm, initials written inside"
              className="mt-1.5 w-full rounded-lg border border-[#C4C6CF] dark:border-[#2C384F] bg-[#F5F7FB] dark:bg-[#0F141D] px-3.5 py-2.5 text-sm text-[#1B1B1E] dark:text-[#E3E2E6] placeholder-[#74777F] dark:placeholder-[#8E9099] focus:border-[#1960A3] dark:focus:border-[#B0C7F7] focus:outline-none"
            />
          </div>

          {/* Photo upload */}
          <div>
            <span className="block text-sm font-semibold text-[#1B1B1E] dark:text-[#E3E2E6]">
              Item Photo (Optional)
            </span>
            <p className="mt-0.5 text-xs text-[#44474E] dark:text-[#C4C6CF]">
              Saved locally in your browser. If omitted, a category visual is displayed automatically.
            </p>

            {imageUrl ? (
              <div className="mt-3 flex items-start gap-4">
                <img
                  src={imageUrl}
                  alt="Uploaded preview"
                  className="h-28 w-36 rounded-lg border border-[#C4C6CF] dark:border-[#2C384F] object-cover"
                />
                <button
                  type="button"
                  onClick={() => setImageUrl(undefined)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#C4C6CF] dark:border-[#2C384F] px-3 py-1.5 text-xs font-semibold text-[#BA1A1A] dark:text-[#FFB4AB] hover:bg-[#FFDAD6]/40 dark:hover:bg-[#93000A]/30 transition-colors"
                >
                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Remove Photo</span>
                </button>
              </div>
            ) : (
              <label
                htmlFor="item-photo-upload"
                className="mt-2.5 inline-flex cursor-pointer items-center gap-2 rounded-lg border border-dashed border-[#74777F] dark:border-[#44474E] bg-[#F5F7FB] dark:bg-[#0F141D] px-4 py-2.5 text-xs font-semibold text-[#1960A3] dark:text-[#B0C7F7] hover:border-[#1960A3] dark:hover:border-[#B0C7F7] transition-colors"
              >
                <ImagePlus className="h-4 w-4" aria-hidden="true" />
                <span>Upload Image (Max 900 KB)</span>
                <input
                  id="item-photo-upload"
                  type="file"
                  accept="image/*"
                  onChange={handleFileChange}
                  className="sr-only"
                />
              </label>
            )}
            {errors.image && (
              <p className="mt-1.5 text-xs font-medium text-[#BA1A1A] dark:text-[#FFB4AB]">
                {errors.image}
              </p>
            )}
          </div>
        </div>

        {/* Contact Details */}
        <div className="pt-6 border-t border-[#C4C6CF]/60 dark:border-[#2C384F] space-y-5">
          <h2 className="font-display text-lg font-semibold text-[#1B1B1E] dark:text-[#E3E2E6]">
            02. Contact Information
          </h2>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="reporter-name"
                className="block text-sm font-semibold text-[#1B1B1E] dark:text-[#E3E2E6]"
              >
                Your Name <span className="text-[#BA1A1A] dark:text-[#FFB4AB]">*</span>
              </label>
              <input
                id="reporter-name"
                type="text"
                value={reporterName}
                onChange={(e) => setReporterName(e.target.value)}
                placeholder="Alex Rivera"
                className="mt-1.5 w-full rounded-lg border border-[#C4C6CF] dark:border-[#2C384F] bg-[#F5F7FB] dark:bg-[#0F141D] px-3.5 py-2.5 text-sm text-[#1B1B1E] dark:text-[#E3E2E6] placeholder-[#74777F] dark:placeholder-[#8E9099] focus:border-[#1960A3] dark:focus:border-[#B0C7F7] focus:outline-none"
              />
              {errors.reporterName && (
                <p className="mt-1.5 text-xs font-medium text-[#BA1A1A] dark:text-[#FFB4AB]">
                  {errors.reporterName}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="reporter-email"
                className="block text-sm font-semibold text-[#1B1B1E] dark:text-[#E3E2E6]"
              >
                Campus Email <span className="text-[#BA1A1A] dark:text-[#FFB4AB]">*</span>
              </label>
              <input
                id="reporter-email"
                type="email"
                value={reporterEmail}
                onChange={(e) => setReporterEmail(e.target.value)}
                placeholder="a.rivera@campus.edu"
                className="mt-1.5 w-full rounded-lg border border-[#C4C6CF] dark:border-[#2C384F] bg-[#F5F7FB] dark:bg-[#0F141D] px-3.5 py-2.5 text-sm text-[#1B1B1E] dark:text-[#E3E2E6] placeholder-[#74777F] dark:placeholder-[#8E9099] focus:border-[#1960A3] dark:focus:border-[#B0C7F7] focus:outline-none"
              />
              {errors.reporterEmail && (
                <p className="mt-1.5 text-xs font-medium text-[#BA1A1A] dark:text-[#FFB4AB]">
                  {errors.reporterEmail}
                </p>
              )}
            </div>
          </div>
        </div>

        {/* Submit Footer */}
        <div className="pt-4 flex flex-wrap items-center justify-end gap-3">
          <Link
            to="/browse"
            className="rounded-lg border border-[#C4C6CF] dark:border-[#2C384F] px-4 py-2.5 text-sm font-semibold text-[#1B1B1E] dark:text-[#E3E2E6] hover:bg-[#E8EEF7] dark:hover:bg-[#232D40] transition-colors"
          >
            Cancel
          </Link>
          <button
            type="submit"
            className="rounded-lg bg-[#00183A] dark:bg-[#B0C7F7] px-5 py-2.5 text-sm font-semibold text-[#FFFFFF] dark:text-[#173057] hover:bg-[#132D54] dark:hover:bg-[#D3E4FF] transition-colors whitespace-nowrap shrink-0"
          >
            {reportType === 'lost' ? 'Submit Lost Report' : 'Submit Found Report'}
          </button>
        </div>
      </form>
    </div>
  );
};
