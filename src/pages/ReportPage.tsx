import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { AlertCircle, ArrowLeft, ImagePlus, Loader2, Sparkles, Trash2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { usePortal } from '../context/PortalContext';
import {
  BUILDING_PICKUP_MAP,
  CAMPUS_BUILDINGS,
  ITEM_CATEGORIES,
} from '../data/sampleItems';
import {
  ImageDescriptionResponse,
  generateItemDescriptionApi,
} from '../lib/aiClient';
import { formatReadableFirestoreError } from '../lib/firestoreErrors';
import { uploadItemImage, validateItemImageFile } from '../lib/storage';
import { CampusBuilding, ItemCategory, ReportType } from '../types/portal';

interface FormErrors {
  itemName?: string;
  locationDetail?: string;
  date?: string;
  description?: string;
  reporterDisplayName?: string;
  image?: string;
  submit?: string;
}

export const ReportPage: React.FC = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const { user, profile } = useAuth();
  const { addReport } = usePortal();

  const initialType: ReportType =
    searchParams.get('type') === 'found' ? 'found' : 'lost';

  const [reportType, setReportType] = useState<ReportType>(initialType);
  const [itemName, setItemName] = useState('');
  const [category, setCategory] = useState<ItemCategory>('Electronics');
  const [location, setLocation] = useState<CampusBuilding>('Main Library');
  const [locationDetail, setLocationDetail] = useState('');
  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [description, setDescription] = useState('');
  const [distinguishingFeatures, setDistinguishingFeatures] = useState('');
  const [reporterDisplayName, setReporterDisplayName] = useState(
    profile?.displayName || user?.displayName || ''
  );

  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [uploadProgress, setUploadProgress] = useState<number | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [aiGenerating, setAiGenerating] = useState(false);
  const [aiAnalysis, setAiAnalysis] = useState<ImageDescriptionResponse | null>(null);
  const [aiError, setAiError] = useState<string | null>(null);
  const [errors, setErrors] = useState<FormErrors>({});

  useEffect(() => {
    const paramType = searchParams.get('type');
    if (paramType === 'found' || paramType === 'lost') {
      setReportType(paramType);
    }
  }, [searchParams]);

  useEffect(() => {
    if (!reporterDisplayName && (profile?.displayName || user?.displayName)) {
      setReporterDisplayName(profile?.displayName || user?.displayName || '');
    }
  }, [profile?.displayName, user?.displayName, reporterDisplayName]);

  useEffect(() => {
    return () => {
      if (previewUrl) {
        URL.revokeObjectURL(previewUrl);
      }
    };
  }, [previewUrl]);

  const handleTypeSwitch = (nextType: ReportType) => {
    setReportType(nextType);
    setSearchParams({ type: nextType });
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const validation = validateItemImageFile(file);
    if (!validation.valid) {
      setErrors((prev) => ({ ...prev, image: validation.error }));
      e.target.value = '';
      return;
    }

    if (previewUrl) {
      URL.revokeObjectURL(previewUrl);
    }

    setSelectedFile(file);
    setPreviewUrl(URL.createObjectURL(file));
    setAiAnalysis(null);
    setAiError(null);
    setErrors((prev) => ({ ...prev, image: undefined }));
  };

  const removeSelectedPhoto = () => {
    if (previewUrl) {
      URL.revokeObjectURL(previewUrl);
    }
    setSelectedFile(null);
    setPreviewUrl(null);
    setUploadProgress(null);
    setAiAnalysis(null);
    setAiError(null);
  };

  const handleGenerateAiDescription = async () => {
    if (!selectedFile) return;
    setAiGenerating(true);
    setAiError(null);
    try {
      const result = await generateItemDescriptionApi(selectedFile);
      setAiAnalysis(result);
      setDescription(result.description);
      if (ITEM_CATEGORIES.includes(result.suggestedCategory)) {
        setCategory(result.suggestedCategory);
      }
      if (!distinguishingFeatures.trim() && result.visibleCharacteristics) {
        setDistinguishingFeatures(result.visibleCharacteristics);
      }
      setErrors((prev) => ({ ...prev, description: undefined }));
    } catch (err) {
      setAiError(
        err instanceof Error
          ? err.message
          : 'Unable to analyze this image right now.'
      );
    } finally {
      setAiGenerating(false);
    }
  };

  const validate = (): boolean => {
    const nextErrors: FormErrors = {};
    if (itemName.trim().length < 3) {
      nextErrors.itemName = 'Enter a short, clear item name (at least 3 characters).';
    }
    if (locationDetail.trim().length < 3) {
      nextErrors.locationDetail = 'Specify the room, floor, or nearby landmark.';
    }
    if (!date) {
      nextErrors.date = 'Select the date the item was lost or found.';
    }
    if (description.trim().length < 10) {
      nextErrors.description = 'Provide at least 10 characters describing the item.';
    }
    if (reporterDisplayName.trim().length < 2) {
      nextErrors.reporterDisplayName = 'Enter a display name for this report.';
    }

    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    if (!validate()) return;

    setIsSubmitting(true);
    setErrors((prev) => ({ ...prev, submit: undefined, image: undefined }));

    try {
      let uploadedImageUrl = '';
      if (selectedFile) {
        setUploadProgress(0);
        uploadedImageUrl = await uploadItemImage(
          selectedFile,
          user.uid,
          (pct) => setUploadProgress(pct)
        );
      }

      const created = await addReport({
        type: reportType,
        itemName,
        category,
        location,
        locationDetail,
        date,
        description,
        distinguishingFeatures,
        reporterDisplayName,
        imageUrl: uploadedImageUrl,
      });

      navigate(`/items/${created.id}?created=1`);
    } catch (err) {
      const readable = formatReadableFirestoreError(err);
      setErrors((prev) => ({ ...prev, submit: readable }));
      setUploadProgress(null);
    } finally {
      setIsSubmitting(false);
    }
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
        {errors.submit && (
          <div
            role="alert"
            className="flex items-start gap-2.5 rounded-lg border border-[#BA1A1A]/40 dark:border-[#FFB4AB]/40 bg-[#FFDAD6]/40 dark:bg-[#93000A]/30 p-3.5 text-xs text-[#93000A] dark:text-[#FFB4AB]"
          >
            <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
            <span>{errors.submit}</span>
          </div>
        )}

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
              value={itemName}
              onChange={(e) => setItemName(e.target.value)}
              placeholder="e.g., Silver MacBook Air Charger, Navy Backpack, Student ID"
              className="mt-1.5 w-full rounded-lg border border-[#C4C6CF] dark:border-[#2C384F] bg-[#F5F7FB] dark:bg-[#0F141D] px-3.5 py-2.5 text-sm text-[#1B1B1E] dark:text-[#E3E2E6] placeholder-[#74777F] dark:placeholder-[#8E9099] focus:border-[#1960A3] dark:focus:border-[#B0C7F7] focus:outline-none"
            />
            {errors.itemName && (
              <p className="mt-1.5 text-xs font-medium text-[#BA1A1A] dark:text-[#FFB4AB]">
                {errors.itemName}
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
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="mt-1.5 w-full rounded-lg border border-[#C4C6CF] dark:border-[#2C384F] bg-[#F5F7FB] dark:bg-[#0F141D] px-3.5 py-2.5 text-sm font-mono tabular-nums text-[#1B1B1E] dark:text-[#E3E2E6] focus:border-[#1960A3] dark:focus:border-[#B0C7F7] focus:outline-none"
              />
              {errors.date && (
                <p className="mt-1.5 text-xs font-medium text-[#BA1A1A] dark:text-[#FFB4AB]">
                  {errors.date}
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
                value={location}
                onChange={(e) => setLocation(e.target.value as CampusBuilding)}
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
              {BUILDING_PICKUP_MAP[location]}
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

          {/* Photo upload to Firebase Storage */}
          <div>
            <span className="block text-sm font-semibold text-[#1B1B1E] dark:text-[#E3E2E6]">
              Item Photo (Optional)
            </span>
            <p className="mt-0.5 text-xs text-[#44474E] dark:text-[#C4C6CF]">
              Uploaded to Firebase Storage (JPG, PNG, WebP, or GIF · max 5 MB).
            </p>

            {previewUrl ? (
              <div className="mt-3 space-y-3">
                <div className="flex items-start gap-4">
                  <img
                    src={previewUrl}
                    alt="Selected item preview"
                    className="h-28 w-36 rounded-lg border border-[#C4C6CF] dark:border-[#2C384F] object-cover"
                  />
                  <div className="space-y-2">
                    <p className="text-xs font-medium text-[#1B1B1E] dark:text-[#E3E2E6]">
                      {selectedFile?.name}
                    </p>
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        disabled={isSubmitting || aiGenerating}
                        onClick={() => void handleGenerateAiDescription()}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-[#00183A] dark:bg-[#B0C7F7] px-3 py-1.5 text-xs font-semibold text-[#FFFFFF] dark:text-[#173057] hover:bg-[#132D54] dark:hover:bg-[#D3E4FF] transition-colors disabled:opacity-50"
                      >
                        {aiGenerating ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                        ) : (
                          <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                        )}
                        <span>
                          {aiGenerating
                            ? 'Analyzing Photo...'
                            : 'AI Generate Description'}
                        </span>
                      </button>

                      <button
                        type="button"
                        disabled={isSubmitting || aiGenerating}
                        onClick={removeSelectedPhoto}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-[#C4C6CF] dark:border-[#2C384F] px-3 py-1.5 text-xs font-semibold text-[#BA1A1A] dark:text-[#FFB4AB] hover:bg-[#FFDAD6]/40 dark:hover:bg-[#93000A]/30 transition-colors disabled:opacity-50"
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Remove Photo</span>
                      </button>
                    </div>
                  </div>
                </div>

                {aiError && (
                  <p className="text-xs font-medium text-[#BA1A1A] dark:text-[#FFB4AB]">
                    {aiError}
                  </p>
                )}

                {aiAnalysis && (
                  <div className="rounded-lg border border-[#1960A3]/35 dark:border-[#94ACDA]/35 bg-[#F5F7FB] dark:bg-[#0F141D] p-3.5 space-y-1.5">
                    <div className="flex items-center gap-1.5 text-xs font-semibold text-[#1960A3] dark:text-[#A2C9FF]">
                      <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>
                        AI Vision Suggestions Applied (review and edit fields above before submitting)
                      </span>
                    </div>
                    <p className="text-xs text-[#44474E] dark:text-[#C4C6CF]">
                      Category:{' '}
                      <span className="font-medium text-[#1B1B1E] dark:text-[#E3E2E6]">
                        {aiAnalysis.suggestedCategory}
                      </span>{' '}
                      · Color:{' '}
                      <span className="font-medium text-[#1B1B1E] dark:text-[#E3E2E6]">
                        {aiAnalysis.detectedColor}
                      </span>{' '}
                      · Brand:{' '}
                      <span className="font-medium text-[#1B1B1E] dark:text-[#E3E2E6]">
                        {aiAnalysis.detectedBrand}
                      </span>
                    </p>
                    {aiAnalysis.visibleCharacteristics && (
                      <p className="text-xs text-[#44474E] dark:text-[#C4C6CF]">
                        Visible traits:{' '}
                        <span className="text-[#1B1B1E] dark:text-[#E3E2E6]">
                          {aiAnalysis.visibleCharacteristics}
                        </span>
                      </p>
                    )}
                  </div>
                )}

                {uploadProgress !== null && (
                  <div className="space-y-1">
                    <div className="flex justify-between text-xs font-mono tabular-nums text-[#44474E] dark:text-[#C4C6CF]">
                      <span>Uploading image to Firebase Storage...</span>
                      <span>{uploadProgress}%</span>
                    </div>
                    <div className="h-2 w-full overflow-hidden rounded-full bg-[#E8EEF7] dark:bg-[#232D40]">
                      <div
                        className="h-full bg-[#1960A3] dark:bg-[#B0C7F7] transition-all duration-150"
                        style={{ width: `${uploadProgress}%` }}
                      />
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <label
                htmlFor="item-photo-upload"
                className="mt-2.5 inline-flex cursor-pointer items-center gap-2 rounded-lg border border-dashed border-[#74777F] dark:border-[#44474E] bg-[#F5F7FB] dark:bg-[#0F141D] px-4 py-2.5 text-xs font-semibold text-[#1960A3] dark:text-[#B0C7F7] hover:border-[#1960A3] dark:hover:border-[#B0C7F7] transition-colors"
              >
                <ImagePlus className="h-4 w-4" aria-hidden="true" />
                <span>Upload Image (Max 5 MB)</span>
                <input
                  id="item-photo-upload"
                  type="file"
                  accept="image/jpeg,image/png,image/webp,image/gif"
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

        {/* Public Display Name (private email remains protected in user profile) */}
        <div className="pt-6 border-t border-[#C4C6CF]/60 dark:border-[#2C384F] space-y-4">
          <h2 className="font-display text-lg font-semibold text-[#1B1B1E] dark:text-[#E3E2E6]">
            02. Reporter Attribution
          </h2>
          <p className="text-xs text-[#44474E] dark:text-[#C4C6CF]">
            Signed in as <span className="font-medium text-[#1B1B1E] dark:text-[#E3E2E6]">{user?.email}</span>. Your email address stays private and is never exposed on public listings.
          </p>

          <div>
            <label
              htmlFor="reporter-name"
              className="block text-sm font-semibold text-[#1B1B1E] dark:text-[#E3E2E6]"
            >
              Public Display Name <span className="text-[#BA1A1A] dark:text-[#FFB4AB]">*</span>
            </label>
            <input
              id="reporter-name"
              type="text"
              value={reporterDisplayName}
              onChange={(e) => setReporterDisplayName(e.target.value)}
              placeholder="Alex Rivera"
              className="mt-1.5 w-full rounded-lg border border-[#C4C6CF] dark:border-[#2C384F] bg-[#F5F7FB] dark:bg-[#0F141D] px-3.5 py-2.5 text-sm text-[#1B1B1E] dark:text-[#E3E2E6] placeholder-[#74777F] dark:placeholder-[#8E9099] focus:border-[#1960A3] dark:focus:border-[#B0C7F7] focus:outline-none"
            />
            {errors.reporterDisplayName && (
              <p className="mt-1.5 text-xs font-medium text-[#BA1A1A] dark:text-[#FFB4AB]">
                {errors.reporterDisplayName}
              </p>
            )}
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
            disabled={isSubmitting}
            className="inline-flex items-center gap-2 rounded-lg bg-[#00183A] dark:bg-[#B0C7F7] px-5 py-2.5 text-sm font-semibold text-[#FFFFFF] dark:text-[#173057] hover:bg-[#132D54] dark:hover:bg-[#D3E4FF] disabled:opacity-50 transition-colors whitespace-nowrap shrink-0"
          >
            {isSubmitting && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
            <span>
              {reportType === 'lost' ? 'Submit Lost Report' : 'Submit Found Report'}
            </span>
          </button>
        </div>
      </form>
    </div>
  );
};
