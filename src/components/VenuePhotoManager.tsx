import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  ImagePlus,
  Link2,
  RotateCcw,
  Star,
  Trash2,
  UploadCloud,
} from 'lucide-react';
import { VenueType } from '../types';
import {
  deleteVenuePhotoFromStorage,
  isFirebaseStorageUrl,
  MAX_GALLERY_PHOTOS,
  uploadVenuePhotoToStorage,
} from '../utils/storageUpload';
import { ImageWithFallback } from './ImageWithFallback';

interface UploadProgressItem {
  id: string;
  fileName: string;
  progress: number;
}

interface VenuePhotoManagerProps {
  ownerId: string;
  venueFolder: string;
  venueType: VenueType;
  photos: string[];
  onChange: (nextPhotos: string[]) => void;
  onUploadStateChange?: (isUploading: boolean) => void;
}

export const VenuePhotoManager: React.FC<VenuePhotoManagerProps> = ({
  ownerId,
  venueFolder,
  venueType,
  photos,
  onChange,
  onUploadStateChange,
}) => {
  const [uploads, setUploads] = useState<UploadProgressItem[]>([]);
  const [dragActive, setDragActive] = useState(false);
  const [urlInput, setUrlInput] = useState('');
  const [uploadError, setUploadError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const latestPhotosRef = useRef<string[]>(photos);

  useEffect(() => {
    latestPhotosRef.current = photos;
  }, [photos]);

  const isUploading = uploads.length > 0;

  useEffect(() => {
    onUploadStateChange?.(isUploading);
  }, [isUploading, onUploadStateChange]);

  const remainingSlots = Math.max(0, MAX_GALLERY_PHOTOS - photos.length);

  const handleFilesSelected = async (fileList: FileList | File[]) => {
    const incoming = Array.from(fileList);
    if (incoming.length === 0) return;

    setUploadError(null);
    const available = MAX_GALLERY_PHOTOS - latestPhotosRef.current.length;
    if (available <= 0) {
      setUploadError(`You can attach up to ${MAX_GALLERY_PHOTOS} photos per venue listing.`);
      return;
    }

    const batch = incoming.slice(0, available);
    if (incoming.length > available) {
      setUploadError(
        `Only ${available} more photo${available === 1 ? '' : 's'} can be added (maximum ${MAX_GALLERY_PHOTOS} per venue).`
      );
    }

    const errors: string[] = [];

    await Promise.all(
      batch.map(async (file, idx) => {
        const taskId = `${Date.now()}-${idx}-${Math.random().toString(36).slice(2, 6)}`;
        setUploads((prev) => [...prev, { id: taskId, fileName: file.name, progress: 0 }]);

        try {
          const { downloadUrl } = await uploadVenuePhotoToStorage({
            file,
            ownerId,
            venueFolder,
            onProgress: (pct) => {
              setUploads((prev) =>
                prev.map((item) => (item.id === taskId ? { ...item, progress: pct } : item))
              );
            },
          });

          const current = latestPhotosRef.current;
          if (!current.includes(downloadUrl) && current.length < MAX_GALLERY_PHOTOS) {
            const next = [...current, downloadUrl];
            latestPhotosRef.current = next;
            onChange(next);
          }
        } catch (err) {
          errors.push(
            `${file.name}: ${err instanceof Error ? err.message : 'Upload failed.'}`
          );
        } finally {
          setUploads((prev) => prev.filter((item) => item.id !== taskId));
        }
      })
    );

    if (errors.length > 0) {
      setUploadError(errors[0]);
    }
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      void handleFilesSelected(e.dataTransfer.files);
    }
  };

  const handleAddUrl = () => {
    setUploadError(null);
    const trimmed = urlInput.trim();
    if (!trimmed) return;
    if (trimmed.length > 2048) {
      setUploadError('Image URL must be 2,048 characters or shorter.');
      return;
    }
    if (!/^https?:\/\/.+/i.test(trimmed) && !trimmed.startsWith('/')) {
      setUploadError('Please enter a valid http:// or https:// image URL.');
      return;
    }
    if (photos.includes(trimmed)) {
      setUploadError('That image is already in this gallery.');
      return;
    }
    if (photos.length >= MAX_GALLERY_PHOTOS) {
      setUploadError(`Maximum ${MAX_GALLERY_PHOTOS} photos reached.`);
      return;
    }
    onChange([...photos, trimmed]);
    setUrlInput('');
  };

  const handleMakeCover = (index: number) => {
    if (index <= 0 || index >= photos.length) return;
    const selected = photos[index];
    const next = [selected, ...photos.filter((_, i) => i !== index)];
    onChange(next);
  };

  const handleMove = (index: number, delta: -1 | 1) => {
    const target = index + delta;
    if (target < 0 || target >= photos.length) return;
    const next = [...photos];
    const [item] = next.splice(index, 1);
    next.splice(target, 0, item);
    onChange(next);
  };

  const handleRemove = (index: number) => {
    const targetUrl = photos[index];
    const next = photos.filter((_, i) => i !== index);
    onChange(next);
    if (targetUrl && isFirebaseStorageUrl(targetUrl)) {
      void deleteVenuePhotoFromStorage(targetUrl);
    }
  };

  const handleClearAll = () => {
    const urls = [...photos];
    onChange([]);
    urls.forEach((u) => {
      if (isFirebaseStorageUrl(u)) {
        void deleteVenuePhotoFromStorage(u);
      }
    });
  };

  return (
    <div className="form-field">
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '12px',
          marginBottom: '6px',
          flexWrap: 'wrap',
        }}
      >
        <label className="form-label" htmlFor="venue_gallery_files" style={{ marginBottom: 0 }}>
          Photo gallery ({photos.length}/{MAX_GALLERY_PHOTOS})
        </label>
        {photos.length > 0 && (
          <button type="button" className="btn btn-ghost btn-sm" onClick={handleClearAll}>
            <RotateCcw className="icon icon--sm" aria-hidden="true" />
            <span>Reset to default {venueType} photo</span>
          </button>
        )}
      </div>

      <input
        ref={fileInputRef}
        id="venue_gallery_files"
        type="file"
        accept="image/*"
        multiple
        onChange={(e) => {
          if (e.target.files) {
            void handleFilesSelected(e.target.files);
          }
        }}
        style={{ display: 'none' }}
      />

      <div
        className={`photo-dropzone ${dragActive ? 'is-drag-active' : ''} ${
          remainingSlots === 0 ? 'is-full' : ''
        }`}
        onDragEnter={(e) => {
          e.preventDefault();
          setDragActive(true);
        }}
        onDragOver={(e) => {
          e.preventDefault();
          setDragActive(true);
        }}
        onDragLeave={(e) => {
          e.preventDefault();
          setDragActive(false);
        }}
        onDrop={handleDrop}
      >
        <UploadCloud className="icon icon--lg photo-dropzone__icon" aria-hidden="true" />
        <div className="photo-dropzone__copy">
          <strong>
            {remainingSlots > 0
              ? 'Drag and drop venue photos, or browse files'
              : `Gallery limit reached (${MAX_GALLERY_PHOTOS}/${MAX_GALLERY_PHOTOS})`}
          </strong>
          <span>
            {remainingSlots > 0
              ? `Uploads securely to Firebase Storage · JPG, PNG, or WebP · Up to ${remainingSlots} more photo${
                  remainingSlots === 1 ? '' : 's'
                }`
              : 'Remove a photo below if you want to upload a different shot.'}
          </span>
        </div>
        <button
          type="button"
          className="btn btn-secondary btn-sm"
          disabled={remainingSlots === 0}
          onClick={() => fileInputRef.current?.click()}
        >
          <ImagePlus className="icon icon--sm" aria-hidden="true" />
          <span>Select Photos</span>
        </button>
      </div>

      {uploads.length > 0 && (
        <div className="photo-upload-list" aria-live="polite">
          {uploads.map((item) => (
            <div key={item.id} className="photo-upload-item">
              <div className="photo-upload-item__head">
                <span className="photo-upload-item__name">{item.fileName}</span>
                <span className="tabular-nums photo-upload-item__pct">{item.progress}%</span>
              </div>
              <div className="photo-upload-bar">
                <div
                  className="photo-upload-bar__fill"
                  style={{ width: `${Math.max(6, item.progress)}%` }}
                />
              </div>
            </div>
          ))}
        </div>
      )}

      {uploadError && (
        <div className="alert alert--danger" role="alert" style={{ marginTop: '10px' }}>
          <span>{uploadError}</span>
        </div>
      )}

      {photos.length > 0 && (
        <div className="photo-manager-grid">
          {photos.map((url, idx) => (
            <div key={`${url}-${idx}`} className="photo-tile">
              <div className="photo-tile__media">
                <ImageWithFallback src={url} alt={`Venue gallery photo ${idx + 1}`} />
                <div className="photo-tile__label">
                  {idx === 0 ? (
                    <span className="photo-tile__cover-tag">
                      <Star className="icon icon--sm" aria-hidden="true" />
                      <span>Cover</span>
                    </span>
                  ) : (
                    <span className="photo-tile__index tabular-nums">#{idx + 1}</span>
                  )}
                </div>
              </div>
              <div className="photo-tile__actions">
                {idx > 0 ? (
                  <button
                    type="button"
                    className="btn btn-ghost btn-sm"
                    onClick={() => handleMakeCover(idx)}
                  >
                    Set cover
                  </button>
                ) : (
                  <span className="sample-note" style={{ paddingLeft: '4px' }}>
                    Primary image
                  </span>
                )}
                <div className="photo-tile__arrows">
                  <button
                    type="button"
                    className="btn btn-ghost btn-sm"
                    disabled={idx === 0}
                    onClick={() => handleMove(idx, -1)}
                    aria-label={`Move photo ${idx + 1} earlier`}
                  >
                    <ArrowLeft className="icon icon--sm" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    className="btn btn-ghost btn-sm"
                    disabled={idx === photos.length - 1}
                    onClick={() => handleMove(idx, 1)}
                    aria-label={`Move photo ${idx + 1} later`}
                  >
                    <ArrowRight className="icon icon--sm" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    className="btn btn-ghost btn-sm"
                    onClick={() => handleRemove(idx)}
                    aria-label={`Remove photo ${idx + 1}`}
                    style={{ color: 'var(--danger)' }}
                  >
                    <Trash2 className="icon icon--sm" aria-hidden="true" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      <div className="photo-url-row">
        <div style={{ position: 'relative', flex: 1 }}>
          <Link2
            className="icon icon--sm"
            aria-hidden="true"
            style={{
              position: 'absolute',
              left: '11px',
              top: '50%',
              transform: 'translateY(-50%)',
              color: 'var(--ink-muted)',
              pointerEvents: 'none',
            }}
          />
          <input
            className="form-input"
            type="url"
            aria-label="Add photo by image URL"
            placeholder="Or paste an image URL (https://...) and click Add"
            style={{ paddingLeft: '34px' }}
            value={urlInput}
            onChange={(e) => setUrlInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                handleAddUrl();
              }
            }}
            disabled={remainingSlots === 0}
          />
        </div>
        <button
          type="button"
          className="btn btn-secondary btn-sm"
          onClick={handleAddUrl}
          disabled={!urlInput.trim() || remainingSlots === 0}
        >
          Add URL
        </button>
      </div>
      <p className="form-hint">
        Photo #1 acts as the listing cover across Marketplace cards and Company Storefronts. Add up
        to {MAX_GALLERY_PHOTOS} photos to showcase seating setups, foyer, stage, and outdoor views.
      </p>
    </div>
  );
};
