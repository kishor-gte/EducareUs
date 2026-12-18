'use client';

import React, { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  CheckCircle2,
  Clock,
  Edit2,
  IndianRupee,
  Plus,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Badge, Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { ConfirmDialog, Modal } from '@/components/ui/modal';
import { paginateItems, PaginationBar } from '@/components/ui/pagination';
import { EmptyState, ErrorState, Skeleton } from '@/components/ui/states';
import { ApiClientError } from '@/lib/api-client';
import {
  adminService,
  type SubscriptionPackageItem,
} from '@/services/admin.service';

export default function AdminSubscriptionsPage() {
  const queryClient = useQueryClient();

  const [modalOpen, setModalOpen] = useState(false);
  const [editingPkg, setEditingPkg] = useState<SubscriptionPackageItem | null>(
    null,
  );
  const [deleteTarget, setDeleteTarget] =
    useState<SubscriptionPackageItem | null>(null);

  const [name, setName] = useState('');
  const [durationMinutes, setDurationMinutes] = useState('30');
  const [priceInRupees, setPriceInRupees] = useState('499');
  const [points, setPoints] = useState<string[]>(['']);
  const [isPopular, setIsPopular] = useState(false);
  const [isActive, setIsActive] = useState(true);
  const [sortOrder, setSortOrder] = useState('0');
  const [saving, setSaving] = useState(false);
  const [page, setPage] = useState(1);

  const packagesQuery = useQuery({
    queryKey: ['admin-subscriptions'],
    queryFn: () => adminService.listSubscriptionPackages(),
  });

  const refreshPackages = async () => {
    await queryClient.invalidateQueries({ queryKey: ['admin-subscriptions'] });
  };

  const openCreateModal = () => {
    setEditingPkg(null);
    setName('');
    setDurationMinutes('30');
    setPriceInRupees('499');
    setPoints(['']);
    setIsPopular(false);
    setIsActive(true);
    setSortOrder('0');
    setModalOpen(true);
  };

  const openEditModal = (pkg: SubscriptionPackageItem) => {
    setEditingPkg(pkg);
    setName(pkg.name);
    setDurationMinutes(String(pkg.durationMinutes));
    setPriceInRupees(String(pkg.priceInRupees));
    setPoints(
      pkg.descriptionPoints.length > 0 ? [...pkg.descriptionPoints] : [''],
    );
    setIsPopular(pkg.isPopular);
    setIsActive(pkg.isActive);
    setSortOrder(String(pkg.sortOrder ?? 0));
    setModalOpen(true);
  };

  const handlePointChange = (index: number, value: string) => {
    setPoints((prev) => prev.map((p, i) => (i === index ? value : p)));
  };

  const handleAddPoint = () => {
    setPoints((prev) => [...prev, '']);
  };

  const handleRemovePoint = (index: number) => {
    setPoints((prev) =>
      prev.length <= 1 ? [''] : prev.filter((_, i) => i !== index),
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedName = name.trim();
    const dur = Number(durationMinutes);
    const price = Number(priceInRupees);
    const order = Number(sortOrder || 0);
    const cleanedPoints = points.map((p) => p.trim()).filter(Boolean);

    if (trimmedName.length < 2) {
      toast.error('Package name must be at least 2 characters.');
      return;
    }
    if (!Number.isInteger(dur) || dur < 1) {
      toast.error('Duration must be at least 1 minute.');
      return;
    }
    if (!Number.isInteger(price) || price < 0) {
      toast.error('Price in rupees must be 0 or greater.');
      return;
    }
    if (cleanedPoints.length === 0) {
      toast.error('Add at least one description point.');
      return;
    }

    setSaving(true);
    try {
      const payload = {
        name: trimmedName,
        durationMinutes: dur,
        priceInRupees: price,
        descriptionPoints: cleanedPoints,
        isPopular,
        isActive,
        sortOrder: Number.isInteger(order) && order >= 0 ? order : 0,
      };

      if (editingPkg) {
        await adminService.updateSubscriptionPackage(editingPkg.id, payload);
        toast.success('Subscription package updated.');
      } else {
        await adminService.createSubscriptionPackage(payload);
        toast.success('Subscription package added.');
      }
      setModalOpen(false);
      await refreshPackages();
    } catch (err) {
      toast.error(
        err instanceof ApiClientError
          ? err.message
          : 'Failed to save subscription package.',
      );
    } finally {
      setSaving(false);
    }
  };

  const handleTogglePopular = async (pkg: SubscriptionPackageItem) => {
    try {
      await adminService.updateSubscriptionPackage(pkg.id, {
        isPopular: !pkg.isPopular,
      });
      toast.success(
        !pkg.isPopular ? 'Marked as Popular.' : 'Removed Popular badge.',
      );
      await refreshPackages();
    } catch (err) {
      toast.error(
        err instanceof ApiClientError
          ? err.message
          : 'Failed to update popular status.',
      );
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setSaving(true);
    try {
      await adminService.deleteSubscriptionPackage(deleteTarget.id);
      toast.success('Subscription package deleted.');
      setDeleteTarget(null);
      await refreshPackages();
    } catch (err) {
      toast.error(
        err instanceof ApiClientError
          ? err.message
          : 'Failed to delete package.',
      );
    } finally {
      setSaving(false);
    }
  };

  const packages = packagesQuery.data ?? [];

  return (
    <div className="space-y-5 max-w-7xl">
      <div className="rounded-2xl border border-slate-200/90 bg-gradient-to-br from-[#F4F5FF] via-white to-indigo-50/50 p-5 sm:p-6 shadow-xs flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight text-[var(--color-text)]">
            Subscription Packages
          </h1>
          <p className="text-sm text-[var(--color-text-secondary)]">
            Create, edit, and manage counselling packages for students.
          </p>
        </div>
        <Button onClick={openCreateModal}>
          <Plus className="h-4 w-4" />
          Add Package
        </Button>
      </div>

      {packagesQuery.isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {[1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-64 rounded-xl" />
          ))}
        </div>
      ) : packagesQuery.isError ? (
        <ErrorState
          message="Failed to load subscription packages."
          onRetry={() => void packagesQuery.refetch()}
        />
      ) : packages.length === 0 ? (
        <Card className="p-8">
          <EmptyState
            title="No subscription packages yet"
            description='Click "Add Package" to create your first counselling package.'
          />
        </Card>
      ) : (
        <>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {paginateItems(packages, page, 9).items.map((pkg) => (
            <Card
              key={pkg.id}
              className={`p-5 flex flex-col justify-between gap-4 ${
                pkg.isPopular
                  ? 'border-[var(--color-primary)] ring-1 ring-[var(--color-primary)]/20'
                  : ''
              }`}
            >
              <div className="space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h2 className="text-base font-bold text-[var(--color-text)]">
                      {pkg.name}
                    </h2>
                    <div className="mt-1 flex flex-wrap items-center gap-1.5">
                      {pkg.isPopular && (
                        <Badge variant="primary">
                          <Sparkles className="h-3 w-3 mr-1 inline" />
                          Popular
                        </Badge>
                      )}
                      <Badge variant={pkg.isActive ? 'success' : 'neutral'}>
                        {pkg.isActive ? 'Active' : 'Inactive'}
                      </Badge>
                    </div>
                  </div>
                </div>

                <div className="flex items-baseline justify-between py-2 border-y border-[var(--color-border)]">
                  <div className="flex items-center text-2xl font-bold text-[var(--color-text)]">
                    <IndianRupee className="h-5 w-5" />
                    <span>{pkg.priceInRupees.toLocaleString('en-IN')}</span>
                  </div>
                  <div className="inline-flex items-center gap-1 text-xs font-medium text-[var(--color-text-secondary)] bg-[var(--color-surface-secondary)] px-2.5 py-1 rounded-full">
                    <Clock className="h-3.5 w-3.5 text-[var(--color-primary)]" />
                    <span>{pkg.durationMinutes} mins</span>
                  </div>
                </div>

                <ul className="space-y-1.5 text-xs text-[var(--color-text-secondary)]">
                  {pkg.descriptionPoints.map((pt, idx) => (
                    <li key={idx} className="flex items-start gap-2">
                      <CheckCircle2 className="h-3.5 w-3.5 text-[var(--color-success)] shrink-0 mt-0.5" />
                      <span>{pt}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="pt-3 border-t border-[var(--color-border)] flex flex-wrap items-center justify-between gap-2">
                <Button
                  size="sm"
                  variant={pkg.isPopular ? 'primary' : 'outline'}
                  onClick={() => void handleTogglePopular(pkg)}
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  {pkg.isPopular ? 'Popular' : 'Set Popular'}
                </Button>
                <div className="flex items-center gap-1.5">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => openEditModal(pkg)}
                  >
                    <Edit2 className="h-3.5 w-3.5" />
                    Edit
                  </Button>
                  <Button
                    size="sm"
                    variant="danger"
                    onClick={() => setDeleteTarget(pkg)}
                    aria-label={`Delete ${pkg.name}`}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                </div>
              </div>
            </Card>
          ))}
        </div>
        <PaginationBar
          {...paginateItems(packages, page, 9)}
          onPageChange={setPage}
        />
        </>
      )}

      {/* Add / Edit Package Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={
          editingPkg ? 'Edit Subscription Package' : 'Add Subscription Package'
        }
        description="Configure package name, duration in minutes, price in rupees, and description points."
      >
        <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4">
          <Input
            label="Package Name"
            placeholder="e.g. Career Pro Mentorship"
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
          />

          <div className="grid grid-cols-2 gap-3">
            <Input
              label="Duration (in minutes)"
              type="number"
              min={1}
              placeholder="e.g. 45"
              value={durationMinutes}
              onChange={(e) => setDurationMinutes(e.target.value)}
              required
            />
            <Input
              label="Price (in ₹ Rupees)"
              type="number"
              min={0}
              placeholder="e.g. 499"
              value={priceInRupees}
              onChange={(e) => setPriceInRupees(e.target.value)}
              required
            />
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label className="block text-[13px] font-medium text-[var(--color-text)]">
                Description (in points)
              </label>
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={handleAddPoint}
              >
                <Plus className="h-3.5 w-3.5" />
                Add Point
              </Button>
            </div>
            <div className="space-y-2">
              {points.map((pt, idx) => (
                <div key={idx} className="flex items-center gap-2">
                  <input
                    type="text"
                    value={pt}
                    onChange={(e) => handlePointChange(idx, e.target.value)}
                    placeholder={`Point ${idx + 1}, e.g. 1-on-1 counselor call`}
                    className="flex-1 h-9 px-3 text-sm bg-white border border-[var(--color-border-strong)] rounded-md focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)]/20 focus:border-[var(--color-primary)]"
                  />
                  <button
                    type="button"
                    onClick={() => handleRemovePoint(idx)}
                    aria-label="Remove point"
                    className="p-2 rounded-md text-[var(--color-text-secondary)] hover:bg-[var(--color-surface-secondary)] cursor-pointer"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 pt-1">
            <label className="flex items-center gap-2.5 p-2.5 rounded-md border border-[var(--color-border)] cursor-pointer">
              <input
                type="checkbox"
                checked={isPopular}
                onChange={(e) => setIsPopular(e.target.checked)}
                className="rounded border-[var(--color-border-strong)]"
              />
              <span className="text-xs font-medium text-[var(--color-text)]">
                Mark as Popular
              </span>
            </label>
            <label className="flex items-center gap-2.5 p-2.5 rounded-md border border-[var(--color-border)] cursor-pointer">
              <input
                type="checkbox"
                checked={isActive}
                onChange={(e) => setIsActive(e.target.checked)}
                className="rounded border-[var(--color-border-strong)]"
              />
              <span className="text-xs font-medium text-[var(--color-text)]">
                Active Package
              </span>
            </label>
          </div>

          <Input
            label="Display Order (optional)"
            type="number"
            min={0}
            value={sortOrder}
            onChange={(e) => setSortOrder(e.target.value)}
          />

          <div className="flex justify-end gap-2 pt-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => setModalOpen(false)}
              disabled={saving}
            >
              Cancel
            </Button>
            <Button type="submit" loading={saving}>
              {editingPkg ? 'Save Changes' : 'Add Package'}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Delete Confirm */}
      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => void handleDelete()}
        title="Delete Subscription Package"
        description={`Are you sure you want to permanently delete "${deleteTarget?.name || ''}"?`}
        confirmLabel="Delete Package"
        danger
        loading={saving}
      />
    </div>
  );
}
