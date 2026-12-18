'use client';

import React, { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Compass, Edit2, FolderTree, Plus } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Badge, Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Modal } from '@/components/ui/modal';
import { EmptyState, ErrorState, Skeleton } from '@/components/ui/states';
import { ApiClientError } from '@/lib/api-client';
import {
  adminService,
  type AdminCareerCategoryItem,
  type AdminCareerRoleItem,
} from '@/services/admin.service';

export default function AdminCareersPage() {
  const queryClient = useQueryClient();
  const [tab, setTab] = useState<'roles' | 'categories'>('roles');

  // Category modal state
  const [catModalOpen, setCatModalOpen] = useState(false);
  const [editingCat, setEditingCat] =
    useState<AdminCareerCategoryItem | null>(null);
  const [catCode, setCatCode] = useState('');
  const [catName, setCatName] = useState('');
  const [catDesc, setCatDesc] = useState('');
  const [catActive, setCatActive] = useState(true);

  // Role modal state
  const [roleModalOpen, setRoleModalOpen] = useState(false);
  const [editingRole, setEditingRole] = useState<AdminCareerRoleItem | null>(
    null,
  );
  const [roleCategoryId, setRoleCategoryId] = useState('');
  const [roleCode, setRoleCode] = useState('');
  const [roleTitle, setRoleTitle] = useState('');
  const [roleSummary, setRoleSummary] = useState('');
  const [roleActive, setRoleActive] = useState(true);

  const [saving, setSaving] = useState(false);

  const categoriesQuery = useQuery({
    queryKey: ['admin-career-categories'],
    queryFn: () => adminService.listCareerCategories(),
  });

  const rolesQuery = useQuery({
    queryKey: ['admin-career-roles'],
    queryFn: () => adminService.listCareerRoles(),
  });

  const categories = categoriesQuery.data ?? [];
  const roles = rolesQuery.data ?? [];

  const refreshAll = async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ['admin-career-categories'] }),
      queryClient.invalidateQueries({ queryKey: ['admin-career-roles'] }),
    ]);
  };

  const openCreateCategory = () => {
    setEditingCat(null);
    setCatCode('');
    setCatName('');
    setCatDesc('');
    setCatActive(true);
    setCatModalOpen(true);
  };

  const openEditCategory = (cat: AdminCareerCategoryItem) => {
    setEditingCat(cat);
    setCatCode(cat.code);
    setCatName(cat.name);
    setCatDesc(cat.description ?? '');
    setCatActive(cat.isActive);
    setCatModalOpen(true);
  };

  const openCreateRole = () => {
    setEditingRole(null);
    setRoleCategoryId(categories[0]?.id ?? '');
    setRoleCode('');
    setRoleTitle('');
    setRoleSummary('');
    setRoleActive(true);
    setRoleModalOpen(true);
  };

  const openEditRole = (role: AdminCareerRoleItem) => {
    setEditingRole(role);
    setRoleCategoryId(role.categoryId);
    setRoleCode(role.code);
    setRoleTitle(role.title);
    setRoleSummary(role.summary ?? '');
    setRoleActive(role.isActive);
    setRoleModalOpen(true);
  };

  const handleSaveCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingCat && catCode.trim().length < 2) {
      toast.error('Category code must be at least 2 characters.');
      return;
    }
    if (catName.trim().length < 2) {
      toast.error('Category name must be at least 2 characters.');
      return;
    }
    setSaving(true);
    try {
      if (editingCat) {
        await adminService.updateCareerCategory(editingCat.id, {
          name: catName.trim(),
          description: catDesc.trim() || undefined,
          isActive: catActive,
        });
        toast.success('Career category updated.');
      } else {
        await adminService.createCareerCategory({
          code: catCode.trim().toUpperCase(),
          name: catName.trim(),
          description: catDesc.trim() || undefined,
          isActive: catActive,
        });
        toast.success('Career category created.');
      }
      setCatModalOpen(false);
      await refreshAll();
    } catch (err) {
      toast.error(
        err instanceof ApiClientError
          ? err.message
          : 'Failed to save career category.',
      );
    } finally {
      setSaving(false);
    }
  };

  const handleSaveRole = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!roleCategoryId) {
      toast.error('Select a career category first.');
      return;
    }
    if (!editingRole && roleCode.trim().length < 2) {
      toast.error('Role code must be at least 2 characters.');
      return;
    }
    if (roleTitle.trim().length < 2) {
      toast.error('Role title must be at least 2 characters.');
      return;
    }
    setSaving(true);
    try {
      if (editingRole) {
        await adminService.updateCareerRole(editingRole.id, {
          categoryId: roleCategoryId,
          title: roleTitle.trim(),
          summary: roleSummary.trim() || undefined,
          isActive: roleActive,
        });
        toast.success('Career role updated.');
      } else {
        await adminService.createCareerRole({
          categoryId: roleCategoryId,
          code: roleCode.trim().toUpperCase(),
          title: roleTitle.trim(),
          summary: roleSummary.trim() || undefined,
          isActive: roleActive,
        });
        toast.success('Career role created.');
      }
      setRoleModalOpen(false);
      await refreshAll();
    } catch (err) {
      toast.error(
        err instanceof ApiClientError
          ? err.message
          : 'Failed to save career role.',
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200/90 bg-gradient-to-br from-[#F4F5FF] via-white to-indigo-50/50 p-5 sm:p-6">
        <div>
          <h1 className="flex items-center gap-2.5 text-xl font-extrabold tracking-tight text-slate-900 sm:text-2xl">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-600 text-white">
              <Compass className="h-4.5 w-4.5" />
            </span>
            Careers Management
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Manage career categories and career roles published to the public
            Careers explorer.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="secondary" onClick={openCreateCategory}>
            <Plus className="mr-1.5 h-4 w-4" />
            New Category
          </Button>
          <Button onClick={openCreateRole} disabled={categories.length === 0}>
            <Plus className="mr-1.5 h-4 w-4" />
            New Career Role
          </Button>
        </div>
      </div>

      <div className="flex gap-2">
        <Button
          variant={tab === 'roles' ? 'primary' : 'secondary'}
          size="sm"
          onClick={() => setTab('roles')}
        >
          <Compass className="mr-1.5 h-4 w-4" />
          Career Roles ({roles.length})
        </Button>
        <Button
          variant={tab === 'categories' ? 'primary' : 'secondary'}
          size="sm"
          onClick={() => setTab('categories')}
        >
          <FolderTree className="mr-1.5 h-4 w-4" />
          Categories ({categories.length})
        </Button>
      </div>

      {categoriesQuery.isLoading || rolesQuery.isLoading ? (
        <div className="space-y-3">
          <Skeleton className="h-24 w-full rounded-2xl" />
          <Skeleton className="h-24 w-full rounded-2xl" />
        </div>
      ) : categoriesQuery.isError || rolesQuery.isError ? (
        <ErrorState
          message="Unable to load career data."
          onRetry={() => void refreshAll()}
        />
      ) : tab === 'roles' ? (
        roles.length === 0 ? (
          <EmptyState
            title="No career roles yet"
            description="Create a career category and add career roles so students can explore them on /careers."
          />
        ) : (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {roles.map((r) => (
              <Card key={r.id} className="flex flex-col justify-between gap-3 p-5">
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <Badge variant="info">{r.code}</Badge>
                      {r.category?.name && (
                        <Badge variant="primary">{r.category.name}</Badge>
                      )}
                    </div>
                    <Badge variant={r.isActive ? 'success' : 'warning'}>
                      {r.isActive ? 'Active' : 'Inactive'}
                    </Badge>
                  </div>
                  <h2 className="text-base font-bold text-slate-900">
                    {r.title}
                  </h2>
                  {r.summary && (
                    <p className="line-clamp-2 text-xs text-slate-600">
                      {r.summary}
                    </p>
                  )}
                </div>
                <div className="flex justify-end border-t border-slate-100 pt-3">
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={() => openEditRole(r)}
                  >
                    <Edit2 className="mr-1.5 h-3.5 w-3.5" />
                    Edit
                  </Button>
                </div>
              </Card>
            ))}
          </div>
        )
      ) : categories.length === 0 ? (
        <EmptyState
          title="No career categories yet"
          description="Create your first career category to organize career roles."
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {categories.map((c) => (
            <Card key={c.id} className="flex flex-col justify-between gap-3 p-5">
              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <Badge variant="info">{c.code}</Badge>
                  <Badge variant={c.isActive ? 'success' : 'warning'}>
                    {c.isActive ? 'Active' : 'Inactive'}
                  </Badge>
                </div>
                <h2 className="text-base font-bold text-slate-900">{c.name}</h2>
                {c.description && (
                  <p className="line-clamp-2 text-xs text-slate-600">
                    {c.description}
                  </p>
                )}
              </div>
              <div className="flex items-center justify-between border-t border-slate-100 pt-3 text-xs text-slate-500">
                <span>{c._count?.careerRoles ?? 0} roles</span>
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={() => openEditCategory(c)}
                >
                  <Edit2 className="mr-1.5 h-3.5 w-3.5" />
                  Edit
                </Button>
              </div>
            </Card>
          ))}
        </div>
      )}

      <Modal
        open={catModalOpen}
        onClose={() => setCatModalOpen(false)}
        title={editingCat ? 'Edit Career Category' : 'New Career Category'}
      >
        <form onSubmit={handleSaveCategory} className="space-y-4">
          {!editingCat && (
            <Input
              label="Code"
              value={catCode}
              onChange={(e) => setCatCode(e.target.value)}
              placeholder="e.g. SOFTWARE_TECH"
              required
            />
          )}
          <Input
            label="Category Name"
            value={catName}
            onChange={(e) => setCatName(e.target.value)}
            placeholder="e.g. Software & Technology"
            required
          />
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">
              Description
            </label>
            <textarea
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
              rows={3}
              value={catDesc}
              onChange={(e) => setCatDesc(e.target.value)}
            />
          </div>
          <label className="flex items-center gap-2 text-sm text-slate-700">
            <input
              type="checkbox"
              checked={catActive}
              onChange={(e) => setCatActive(e.target.checked)}
            />
            Active (visible on user side)
          </label>
          <div className="flex justify-end gap-2 pt-2">
            <Button
              type="button"
              variant="secondary"
              onClick={() => setCatModalOpen(false)}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={saving}>
              {saving ? 'Saving...' : 'Save'}
            </Button>
          </div>
        </form>
      </Modal>

      <Modal
        open={roleModalOpen}
        onClose={() => setRoleModalOpen(false)}
        title={editingRole ? 'Edit Career Role' : 'New Career Role'}
      >
        <form onSubmit={handleSaveRole} className="space-y-4">
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">
              Category
            </label>
            <select
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
              value={roleCategoryId}
              onChange={(e) => setRoleCategoryId(e.target.value)}
              required
            >
              <option value="">Select category...</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name} ({c.code})
                </option>
              ))}
            </select>
          </div>
          {!editingRole && (
            <Input
              label="Role Code"
              value={roleCode}
              onChange={(e) => setRoleCode(e.target.value)}
              placeholder="e.g. DATA_SCIENTIST"
              required
            />
          )}
          <Input
            label="Role Title"
            value={roleTitle}
            onChange={(e) => setRoleTitle(e.target.value)}
            placeholder="e.g. Data Scientist"
            required
          />
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">
              Summary
            </label>
            <textarea
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
              rows={3}
              value={roleSummary}
              onChange={(e) => setRoleSummary(e.target.value)}
            />
          </div>
          <label className="flex items-center gap-2 text-sm text-slate-700">
            <input
              type="checkbox"
              checked={roleActive}
              onChange={(e) => setRoleActive(e.target.checked)}
            />
            Active (visible on user side)
          </label>
          <div className="flex justify-end gap-2 pt-2">
            <Button
              type="button"
              variant="secondary"
              onClick={() => setRoleModalOpen(false)}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={saving}>
              {saving ? 'Saving...' : 'Save'}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
