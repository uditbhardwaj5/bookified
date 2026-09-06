'use client';

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { useAuth } from '@/context/AuthContext';
import { adminApi } from '@/lib/api';
import { AdminUserRecord } from '@/types';
import { toast } from 'sonner';
import Image from 'next/image';
import Link from 'next/link';
import {
  Shield,
  ShieldCheck,
  BookOpen,
  Trash2,
  UserPlus,
  Search,
  RefreshCw,
  X,
  Lock,
  Mail,
  User as UserIcon,
  FileText,
  ExternalLink,
  ShieldAlert,
  Loader2,
} from 'lucide-react';

export default function AdminPage() {
  const { user: currentUser, isAuthenticated, isLoading: isAuthLoading, openAuthModal } = useAuth();

  const [users, setUsers] = useState<AdminUserRecord[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedPlanFilter, setSelectedPlanFilter] = useState<string>('all');
  const [selectedRoleFilter, setSelectedRoleFilter] = useState<string>('all');

  // Modals state
  const [isAddAdminOpen, setIsAddAdminOpen] = useState(false);
  const [inspectingUserBooks, setInspectingUserBooks] = useState<AdminUserRecord | null>(null);

  // New admin form state
  const [newAdminName, setNewAdminName] = useState('');
  const [newAdminEmail, setNewAdminEmail] = useState('');
  const [newAdminPassword, setNewAdminPassword] = useState('');
  const [newAdminRole, setNewAdminRole] = useState<'admin' | 'user'>('admin');
  const [newAdminPlan, setNewAdminPlan] = useState<'free' | 'standard' | 'pro'>('pro');
  const [isCreatingAdmin, setIsCreatingAdmin] = useState(false);
  const [deletingUserId, setDeletingUserId] = useState<string | null>(null);
  const [updatingRoleId, setUpdatingRoleId] = useState<string | null>(null);

  const fetchUsers = useCallback(async () => {
    setIsLoading(true);
    try {
      const res = await adminApi.getUsers();
      if (res.success && res.data) {
        setUsers(res.data.users);
      }
    } catch (error: any) {
      toast.error(error.message || 'Failed to load user records');
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    if (isAuthenticated && currentUser?.role === 'admin') {
      fetchUsers();
    }
  }, [isAuthenticated, currentUser, fetchUsers]);

  // Filtered users list
  const filteredUsers = useMemo(() => {
    return users.filter((u) => {
      const matchesSearch =
        u.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        u.email.toLowerCase().includes(searchQuery.toLowerCase());

      const matchesPlan =
        selectedPlanFilter === 'all' || u.plan.toLowerCase() === selectedPlanFilter.toLowerCase();

      const matchesRole =
        selectedRoleFilter === 'all' || u.role.toLowerCase() === selectedRoleFilter.toLowerCase();

      return matchesSearch && matchesPlan && matchesRole;
    });
  }, [users, searchQuery, selectedPlanFilter, selectedRoleFilter]);

  // Handle Add Admin Form Submit
  const handleCreateAdmin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newAdminName.trim() || !newAdminEmail.trim() || !newAdminPassword.trim()) {
      toast.error('Please fill in all required fields');
      return;
    }

    if (newAdminPassword.length < 6) {
      toast.error('Password must be at least 6 characters');
      return;
    }

    setIsCreatingAdmin(true);
    try {
      const res = await adminApi.createAdmin({
        name: newAdminName.trim(),
        email: newAdminEmail.trim(),
        password: newAdminPassword,
        role: newAdminRole,
        plan: newAdminPlan,
      });

      if (res.success) {
        toast.success(res.message || 'Administrator created successfully!');
        setIsAddAdminOpen(false);
        setNewAdminName('');
        setNewAdminEmail('');
        setNewAdminPassword('');
        setNewAdminRole('admin');
        setNewAdminPlan('pro');
        await fetchUsers();
      }
    } catch (error: any) {
      toast.error(error.message || 'Failed to create administrator account');
    } finally {
      setIsCreatingAdmin(false);
    }
  };

  // Handle User Deletion (Direct toast alert like BookCard)
  const handleDeleteUser = async (targetUser: AdminUserRecord) => {
    if (targetUser.id === currentUser?.id) {
      toast.error('Cannot delete your own administrator account');
      return;
    }

    if (deletingUserId) return;

    setDeletingUserId(targetUser.id);
    try {
      const res = await adminApi.deleteUser(targetUser.id);
      if (res.success) {
        toast.success(res.message || 'User deleted successfully');
        await fetchUsers();
      } else {
        toast.error('Failed to delete user');
      }
    } catch (error: any) {
      toast.error(error.message || 'Failed to delete user');
    } finally {
      setDeletingUserId(null);
    }
  };

  // Handle Role Toggle
  const handleToggleRole = async (targetUser: AdminUserRecord) => {
    if (targetUser.id === currentUser?.id) {
      toast.error('Cannot change your own administrator status');
      return;
    }

    const nextRole: 'admin' | 'user' = targetUser.role === 'admin' ? 'user' : 'admin';
    setUpdatingRoleId(targetUser.id);
    try {
      const res = await adminApi.updateUserRole(targetUser.id, nextRole);
      if (res.success) {
        toast.success(`Role for ${targetUser.name} changed to ${nextRole}`);
        await fetchUsers();
      }
    } catch (error: any) {
      toast.error(error.message || 'Failed to update role');
    } finally {
      setUpdatingRoleId(null);
    }
  };

  // Format file size
  const formatFileSize = (bytes: number) => {
    if (!bytes) return '0 KB';
    const mb = bytes / (1024 * 1024);
    if (mb >= 1) return `${mb.toFixed(1)} MB`;
    return `${(bytes / 1024).toFixed(0)} KB`;
  };

  // Format date
  const formatDate = (dateString?: string) => {
    if (!dateString) return '—';
    try {
      return new Date(dateString).toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
      });
    } catch {
      return dateString;
    }
  };

  // Auth checking state
  if (isAuthLoading) {
    return (
      <div className="flex justify-center items-center min-h-[60vh]">
        <div className="w-10 h-10 rounded-full border-3 border-[#663820] border-t-transparent animate-spin" />
      </div>
    );
  }

  // Not authenticated state
  if (!isAuthenticated) {
    return (
      <div className="container wrapper py-16 max-w-2xl text-center">
        <div className="bg-white rounded-3xl p-10 border border-[rgba(33,42,59,0.12)] shadow-xl">
          <div className="w-16 h-16 rounded-2xl bg-amber-50 text-[#663820] flex items-center justify-center mx-auto mb-5">
            <Lock className="w-8 h-8" />
          </div>
          <h2 className="text-3xl font-serif font-bold text-[#212a3b] mb-3">Admin Access Required</h2>
          <p className="text-[#3d485e] mb-8 text-sm sm:text-base">
            Please sign in with your administrator account to access the administrative dashboard.
          </p>
          <button
            onClick={() => openAuthModal('sign-in')}
            className="px-6 py-3 bg-[#212a3b] hover:bg-[#3d485e] text-white font-semibold rounded-xl shadow-md transition-all cursor-pointer"
          >
            Sign In as Admin
          </button>
        </div>
      </div>
    );
  }

  // Non-admin user access denied state
  if (currentUser?.role !== 'admin') {
    return (
      <div className="container wrapper py-16 max-w-2xl text-center">
        <div className="bg-white rounded-3xl p-10 border border-red-100 shadow-xl">
          <div className="w-16 h-16 rounded-2xl bg-red-50 text-red-600 flex items-center justify-center mx-auto mb-5">
            <ShieldAlert className="w-8 h-8" />
          </div>
          <h2 className="text-3xl font-serif font-bold text-[#212a3b] mb-3">Access Restricted</h2>
          <p className="text-[#3d485e] mb-8 text-sm sm:text-base">
            You do not have administrator permissions to view this panel. Please contact an administrator if you believe this is an error.
          </p>
          <Link
            href="/"
            className="inline-flex items-center gap-2 px-6 py-3 bg-[#212a3b] hover:bg-[#3d485e] text-white font-semibold rounded-xl shadow-md transition-all"
          >
            Back to Home
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="container wrapper py-8 max-w-7xl">
      {/* Clean Header Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div>
          <h1 className="text-3xl font-serif font-bold text-[#212a3b]">Admin Panel</h1>
          <p className="text-sm text-[#3d485e] mt-1">
            Manage users, subscription tiers, uploaded books, and administrators.
          </p>
        </div>

        {/* Action Buttons */}
        <div className="flex items-center gap-3">
          <button
            onClick={fetchUsers}
            disabled={isLoading}
            className="p-2.5 bg-white border border-[rgba(33,42,59,0.15)] text-[#212a3b] hover:bg-[#f8f4e9] rounded-xl transition-all shadow-2xs cursor-pointer disabled:opacity-50"
            title="Refresh list"
          >
            <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`} />
          </button>
          <button
            onClick={() => setIsAddAdminOpen(true)}
            className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#212a3b] hover:bg-[#3d485e] text-white font-semibold text-sm rounded-xl shadow-sm transition-all cursor-pointer"
          >
            <UserPlus className="w-4 h-4" />
            <span>Add Admin</span>
          </button>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-white rounded-2xl p-4 border border-[rgba(33,42,59,0.10)] shadow-xs mb-6 flex flex-col md:flex-row items-stretch md:items-center justify-between gap-4">
        {/* Search */}
        <div className="relative flex-1">
          <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-gray-400">
            <Search className="w-4 h-4" />
          </div>
          <input
            type="text"
            placeholder="Search by user name or email address..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-10 pr-4 py-2 bg-[#f8f4e9]/40 border border-[rgba(33,42,59,0.12)] rounded-xl text-sm text-[#212a3b] placeholder-gray-400 focus:outline-hidden focus:ring-2 focus:ring-[#212a3b] focus:bg-white transition-all"
          />
        </div>

        {/* Filters */}
        <div className="flex flex-wrap items-center gap-3">
          {/* Plan Filter */}
          <div className="flex items-center gap-1.5 text-xs">
            <span className="text-gray-500 font-medium">Plan:</span>
            <select
              value={selectedPlanFilter}
              onChange={(e) => setSelectedPlanFilter(e.target.value)}
              className="bg-[#f8f4e9]/40 border border-[rgba(33,42,59,0.12)] rounded-xl px-3 py-1.5 text-xs text-[#212a3b] font-medium focus:outline-hidden cursor-pointer"
            >
              <option value="all">All Plans</option>
              <option value="pro">Pro</option>
              <option value="standard">Standard</option>
              <option value="free">Free</option>
            </select>
          </div>

          {/* Role Filter */}
          <div className="flex items-center gap-1.5 text-xs">
            <span className="text-gray-500 font-medium">Role:</span>
            <select
              value={selectedRoleFilter}
              onChange={(e) => setSelectedRoleFilter(e.target.value)}
              className="bg-[#f8f4e9]/40 border border-[rgba(33,42,59,0.12)] rounded-xl px-3 py-1.5 text-xs text-[#212a3b] font-medium focus:outline-hidden cursor-pointer"
            >
              <option value="all">All Roles</option>
              <option value="admin">Admins Only</option>
              <option value="user">Users Only</option>
            </select>
          </div>

          {(searchQuery || selectedPlanFilter !== 'all' || selectedRoleFilter !== 'all') && (
            <button
              onClick={() => {
                setSearchQuery('');
                setSelectedPlanFilter('all');
                setSelectedRoleFilter('all');
              }}
              className="text-xs text-[#663820] hover:underline font-semibold cursor-pointer ml-1"
            >
              Reset
            </button>
          )}
        </div>
      </div>

      {/* Users Table Container */}
      <div className="bg-white rounded-2xl border border-[rgba(33,42,59,0.12)] shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-[#f8f4e9]/60 border-b border-[rgba(33,42,59,0.08)] text-[11px] font-bold uppercase tracking-wider text-gray-500">
                <th className="py-3.5 px-4 sm:px-6">User</th>
                <th className="py-3.5 px-4">Role</th>
                <th className="py-3.5 px-4">Subscription Plan</th>
                <th className="py-3.5 px-4">Books Uploaded</th>
                <th className="py-3.5 px-4">Joined Date</th>
                <th className="py-3.5 px-4 sm:px-6 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 text-sm">
              {isLoading ? (
                <tr>
                  <td colSpan={6} className="py-12 text-center">
                    <div className="flex justify-center items-center gap-2 text-gray-500 text-sm">
                      <div className="w-5 h-5 rounded-full border-2 border-[#663820] border-t-transparent animate-spin" />
                      <span>Loading user records...</span>
                    </div>
                  </td>
                </tr>
              ) : filteredUsers.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-gray-500 text-sm">
                    No users found matching the selected search criteria.
                  </td>
                </tr>
              ) : (
                filteredUsers.map((u) => {
                  const isSelf = u.id === currentUser?.id;
                  const isDeletingThisUser = deletingUserId === u.id;
                  const initials = u.name
                    ? u.name
                        .split(' ')
                        .map((n) => n[0])
                        .join('')
                        .toUpperCase()
                        .slice(0, 2)
                    : 'U';

                  const planBadgeColor =
                    u.plan === 'pro'
                      ? 'bg-amber-100 text-amber-900 border-amber-300'
                      : u.plan === 'standard'
                      ? 'bg-orange-100 text-orange-900 border-orange-300'
                      : 'bg-gray-100 text-gray-700 border-gray-200';

                  return (
                    <tr
                      key={u.id}
                      className="hover:bg-[#f8f4e9]/25 transition-colors"
                    >
                      {/* User Column */}
                      <td className="py-4 px-4 sm:px-6">
                        <div className="flex items-center gap-3">
                          <div className="w-9 h-9 rounded-full bg-[#212a3b] text-[#f8f4e9] flex items-center justify-center font-medium text-xs shadow-2xs shrink-0">
                            {initials}
                          </div>
                          <div className="min-w-0">
                            <div className="flex items-center gap-2">
                              <p className="font-bold text-[#212a3b] truncate">{u.name}</p>
                              {isSelf && (
                                <span className="text-[10px] bg-blue-100 text-blue-800 font-bold px-1.5 py-0.2 rounded-md">
                                  You
                                </span>
                              )}
                            </div>
                            <p className="text-xs text-gray-500 truncate">{u.email}</p>
                          </div>
                        </div>
                      </td>

                      {/* Role Column */}
                      <td className="py-4 px-4">
                        {u.role === 'admin' ? (
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold bg-purple-100 text-purple-900 border border-purple-200">
                            <Shield className="w-3 h-3 text-purple-700" />
                            <span>Admin</span>
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium bg-gray-100 text-gray-700 border border-gray-200">
                            <UserIcon className="w-3 h-3 text-gray-500" />
                            <span>User</span>
                          </span>
                        )}
                      </td>

                      {/* Subscription Plan Column */}
                      <td className="py-4 px-4">
                        <div className="flex flex-col items-start gap-1">
                          <span
                            className={`text-xs font-bold px-2.5 py-0.5 rounded-full border uppercase tracking-wider ${planBadgeColor}`}
                          >
                            {u.plan}
                          </span>
                          <span className="text-[11px] text-gray-400">
                            Status: <span className="text-emerald-700 font-medium">{u.subscriptionStatus}</span>
                          </span>
                        </div>
                      </td>

                      {/* Books Uploaded Column */}
                      <td className="py-4 px-4">
                        <div className="flex items-center gap-2">
                          <button
                            onClick={() => setInspectingUserBooks(u)}
                            className="inline-flex items-center gap-1.5 px-3 py-1 bg-[#f8f4e9] hover:bg-[#efe6d3] text-[#663820] text-xs font-bold rounded-lg border border-[#663820]/20 transition-all cursor-pointer"
                          >
                            <BookOpen className="w-3.5 h-3.5" />
                            <span>{u.booksCount} {u.booksCount === 1 ? 'Book' : 'Books'}</span>
                          </button>
                        </div>
                      </td>

                      {/* Joined Date */}
                      <td className="py-4 px-4 text-xs text-gray-500">
                        {formatDate(u.createdAt)}
                      </td>

                      {/* Actions Column */}
                      <td className="py-4 px-4 sm:px-6 text-right">
                        <div className="inline-flex items-center gap-2 justify-end">
                          {/* Role Toggle Button */}
                          <button
                            onClick={() => handleToggleRole(u)}
                            disabled={isSelf || updatingRoleId === u.id || isDeletingThisUser}
                            className={`px-2.5 py-1 text-xs font-semibold rounded-lg border transition-all cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
                              u.role === 'admin'
                                ? 'border-gray-300 text-gray-700 hover:bg-gray-100'
                                : 'border-purple-300 text-purple-700 hover:bg-purple-50'
                            }`}
                            title={
                              isSelf
                                ? 'Cannot modify your own role'
                                : u.role === 'admin'
                                ? 'Demote to regular user'
                                : 'Promote to admin'
                            }
                          >
                            {updatingRoleId === u.id
                              ? 'Updating...'
                              : u.role === 'admin'
                              ? 'Make User'
                              : 'Make Admin'}
                          </button>

                          {/* Delete User Button (Direct action like BookCard) */}
                          <button
                            onClick={() => handleDeleteUser(u)}
                            disabled={isSelf || isDeletingThisUser}
                            className="p-1.5 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-all cursor-pointer disabled:opacity-30 disabled:cursor-not-allowed"
                            title={isSelf ? 'Cannot delete yourself' : `Delete ${u.name}`}
                          >
                            {isDeletingThisUser ? (
                              <Loader2 className="w-4 h-4 animate-spin text-red-600" />
                            ) : (
                              <Trash2 className="w-4 h-4" />
                            )}
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* ============================================================ */}
      {/* MODAL 1: ADD NEW ADMIN / USER MODAL                          */}
      {/* ============================================================ */}
      {isAddAdminOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in duration-200">
          <div
            className="relative w-full max-w-md bg-white rounded-3xl shadow-2xl border border-[rgba(33,42,59,0.12)] p-6 sm:p-8 animate-in zoom-in-95 duration-200"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              onClick={() => setIsAddAdminOpen(false)}
              className="absolute top-4 right-4 p-2 text-gray-400 hover:text-gray-700 rounded-full hover:bg-gray-100 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="flex items-center gap-3 mb-6">
              <div className="p-3 bg-purple-100 text-purple-800 rounded-2xl">
                <ShieldCheck className="w-6 h-6" />
              </div>
              <div>
                <h3 className="text-xl font-serif font-bold text-[#212a3b]">Add Administrator</h3>
                <p className="text-xs text-gray-500">Create a new user with administrative privileges</p>
              </div>
            </div>

            <form onSubmit={handleCreateAdmin} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-[#212a3b] uppercase tracking-wider mb-1.5">
                  Full Name
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-gray-400">
                    <UserIcon className="w-4 h-4" />
                  </div>
                  <input
                    type="text"
                    required
                    placeholder="Admin Name"
                    value={newAdminName}
                    onChange={(e) => setNewAdminName(e.target.value)}
                    className="w-full pl-10 pr-4 py-2.5 bg-[#f8f4e9]/40 border border-[rgba(33,42,59,0.15)] rounded-xl text-sm text-[#212a3b] placeholder-gray-400 focus:outline-hidden focus:ring-2 focus:ring-[#212a3b] focus:bg-white transition-all"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#212a3b] uppercase tracking-wider mb-1.5">
                  Email Address
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-gray-400">
                    <Mail className="w-4 h-4" />
                  </div>
                  <input
                    type="email"
                    required
                    placeholder="admin@bookified.com"
                    value={newAdminEmail}
                    onChange={(e) => setNewAdminEmail(e.target.value)}
                    className="w-full pl-10 pr-4 py-2.5 bg-[#f8f4e9]/40 border border-[rgba(33,42,59,0.15)] rounded-xl text-sm text-[#212a3b] placeholder-gray-400 focus:outline-hidden focus:ring-2 focus:ring-[#212a3b] focus:bg-white transition-all"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#212a3b] uppercase tracking-wider mb-1.5">
                  Password (min. 6 characters)
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-gray-400">
                    <Lock className="w-4 h-4" />
                  </div>
                  <input
                    type="password"
                    required
                    minLength={6}
                    placeholder="••••••••"
                    value={newAdminPassword}
                    onChange={(e) => setNewAdminPassword(e.target.value)}
                    className="w-full pl-10 pr-4 py-2.5 bg-[#f8f4e9]/40 border border-[rgba(33,42,59,0.15)] rounded-xl text-sm text-[#212a3b] placeholder-gray-400 focus:outline-hidden focus:ring-2 focus:ring-[#212a3b] focus:bg-white transition-all"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#212a3b] uppercase tracking-wider mb-1.5">
                    Role
                  </label>
                  <select
                    value={newAdminRole}
                    onChange={(e) => setNewAdminRole(e.target.value as 'admin' | 'user')}
                    className="w-full px-3 py-2.5 bg-[#f8f4e9]/40 border border-[rgba(33,42,59,0.15)] rounded-xl text-sm text-[#212a3b] font-medium focus:outline-hidden"
                  >
                    <option value="admin">Administrator</option>
                    <option value="user">Regular User</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#212a3b] uppercase tracking-wider mb-1.5">
                    Plan
                  </label>
                  <select
                    value={newAdminPlan}
                    onChange={(e) => setNewAdminPlan(e.target.value as 'free' | 'standard' | 'pro')}
                    className="w-full px-3 py-2.5 bg-[#f8f4e9]/40 border border-[rgba(33,42,59,0.15)] rounded-xl text-sm text-[#212a3b] font-medium focus:outline-hidden"
                  >
                    <option value="pro">Pro</option>
                    <option value="standard">Standard</option>
                    <option value="free">Free</option>
                  </select>
                </div>
              </div>

              <div className="flex items-center gap-3 pt-3">
                <button
                  type="button"
                  onClick={() => setIsAddAdminOpen(false)}
                  className="flex-1 py-2.5 px-4 rounded-xl border border-gray-300 text-gray-700 font-semibold text-sm hover:bg-gray-50 transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isCreatingAdmin}
                  className="flex-1 py-2.5 px-4 rounded-xl bg-[#212a3b] hover:bg-[#3d485e] text-white font-semibold text-sm transition-all shadow-md cursor-pointer disabled:opacity-50"
                >
                  {isCreatingAdmin ? 'Creating...' : 'Create Account'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ============================================================ */}
      {/* MODAL 2: USER'S UPLOADED BOOKS INSPECTOR                     */}
      {/* ============================================================ */}
      {inspectingUserBooks && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in duration-200">
          <div
            className="relative w-full max-w-2xl bg-white rounded-3xl shadow-2xl border border-[rgba(33,42,59,0.12)] p-6 sm:p-8 max-h-[85vh] flex flex-col animate-in zoom-in-95 duration-200"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              onClick={() => setInspectingUserBooks(null)}
              className="absolute top-4 right-4 p-2 text-gray-400 hover:text-gray-700 rounded-full hover:bg-gray-100 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>

            {/* Header */}
            <div className="flex items-center gap-3 mb-6 pb-4 border-b border-gray-100">
              <div className="p-3 bg-amber-100 text-[#663820] rounded-2xl">
                <BookOpen className="w-6 h-6" />
              </div>
              <div>
                <h3 className="text-xl font-serif font-bold text-[#212a3b]">
                  Books by {inspectingUserBooks.name}
                </h3>
                <p className="text-xs text-gray-500">
                  {inspectingUserBooks.email} • {inspectingUserBooks.booksCount} total books uploaded
                </p>
              </div>
            </div>

            {/* Books List */}
            <div className="overflow-y-auto flex-1 pr-1 space-y-3">
              {inspectingUserBooks.books.length === 0 ? (
                <div className="text-center py-12">
                  <FileText className="w-12 h-12 text-gray-300 mx-auto mb-2" />
                  <p className="text-sm font-medium text-gray-600">No books uploaded yet</p>
                  <p className="text-xs text-gray-400 mt-1">
                    This user has not uploaded any PDFs to their library.
                  </p>
                </div>
              ) : (
                inspectingUserBooks.books.map((b) => (
                  <div
                    key={b.id}
                    className="flex items-center justify-between p-3.5 bg-[#f8f4e9]/50 border border-[rgba(33,42,59,0.08)] rounded-2xl hover:bg-[#f8f4e9] transition-colors"
                  >
                    <div className="flex items-center gap-3.5 min-w-0">
                      {/* Thumbnail */}
                      <div className="w-12 h-16 rounded-lg bg-[#212a3b]/5 overflow-hidden relative shrink-0 border border-gray-200 flex items-center justify-center">
                        {b.coverURL ? (
                          <Image
                            src={b.coverURL}
                            alt={b.title}
                            fill
                            className="object-cover"
                            sizes="48px"
                          />
                        ) : (
                          <BookOpen className="w-5 h-5 text-[#663820]" />
                        )}
                      </div>

                      {/* Book metadata */}
                      <div className="min-w-0">
                        <h4 className="font-bold text-sm text-[#212a3b] truncate">{b.title}</h4>
                        <p className="text-xs text-gray-500 truncate">By {b.author}</p>
                        <div className="flex items-center gap-3 text-[11px] text-gray-400 mt-1">
                          <span>{formatFileSize(b.fileSize)}</span>
                          <span>•</span>
                          <span>{b.totalSegments} segments</span>
                          <span>•</span>
                          <span>{formatDate(b.createdAt)}</span>
                        </div>
                      </div>
                    </div>

                    {/* Link */}
                    <div className="shrink-0 ml-3">
                      <Link
                        href={`/books/${b.slug}`}
                        target="_blank"
                        className="p-2 text-gray-500 hover:text-[#663820] hover:bg-white rounded-xl transition-colors inline-flex items-center gap-1 text-xs font-semibold"
                      >
                        <span>View</span>
                        <ExternalLink className="w-3.5 h-3.5" />
                      </Link>
                    </div>
                  </div>
                ))
              )}
            </div>

            {/* Footer */}
            <div className="mt-4 pt-3 border-t border-gray-100 flex justify-end">
              <button
                onClick={() => setInspectingUserBooks(null)}
                className="px-5 py-2 rounded-xl bg-gray-100 hover:bg-gray-200 text-gray-700 font-semibold text-sm transition-colors cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
