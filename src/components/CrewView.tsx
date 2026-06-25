import React, { useState } from "react";
import { useApp } from "../context/AppContext";
import { 
  Plus, Search, Filter, Mail, Phone, Shield, QrCode, X, Edit2, Trash2, 
  UserPlus, Upload, CreditCard, ChevronDown, CheckCircle, Loader2, Lock
} from "lucide-react";
import { UserProfile, UserRole } from "../types";

export const CrewView: React.FC = () => {
  const { 
    users, createUserProfile, updateUserProfile, deleteUserProfile, activeRole, currentUserProfile 
  } = useApp();

  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState<string>("all");
  const [showModal, setShowModal] = useState(false);
  const [editingUser, setEditingUser] = useState<UserProfile | null>(null);
  const [deleteConfirmId, setDeleteConfirmId] = useState<string | null>(null);

  // Form states
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [role, setRole] = useState<UserRole>("crew");
  const [profileImage, setProfileImage] = useState("");
  const [qrCodeImage, setQrCodeImage] = useState("");
  const [upiId, setUpiId] = useState("");
  const [password, setPassword] = useState("");
  
  const [qrPreview, setQrPreview] = useState("");
  const [photoPreview, setPhotoPreview] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  // Handle Photo/QR Upload & Convert to Base64 (Reliable Local Fallback!)
  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>, type: "profile" | "qr") => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        const base64String = reader.result as string;
        if (type === "profile") {
          setProfileImage(base64String);
          setPhotoPreview(base64String);
        } else {
          setQrCodeImage(base64String);
          setQrPreview(base64String);
        }
      };
      reader.readAsDataURL(file);
    }
  };

  const handleOpenAdd = () => {
    setEditingUser(null);
    setName("");
    setEmail("");
    setPhone("");
    setRole("crew");
    setProfileImage("");
    setQrCodeImage("");
    setUpiId("");
    setPassword("");
    setPhotoPreview("");
    setQrPreview("");
    setError("");
    setShowModal(true);
  };

  const handleOpenEdit = (user: UserProfile) => {
    setEditingUser(user);
    setName(user.name);
    setEmail(user.email);
    setPhone(user.phone);
    setRole(user.role);
    setProfileImage(user.profileImage);
    setQrCodeImage(user.qrCodeImage);
    setUpiId(user.upiId || "");
    setPassword(user.password || "");
    setPhotoPreview(user.profileImage);
    setQrPreview(user.qrCodeImage);
    setError("");
    setShowModal(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    if (!name || !email) {
      setError("Name and Email are required.");
      setLoading(false);
      return;
    }

    try {
      const finalProfileImage = profileImage || `https://api.dicebear.com/7.x/bottts/svg?seed=${name}`;
      const finalUpiId = upiId || `${email.split("@")[0]}@upi`;
      const finalQrCodeImage = `https://api.qrserver.com/v1/create-qr-code/?size=300x300&data=upi://pay?pa=${encodeURIComponent(finalUpiId)}&pn=${encodeURIComponent(name)}&am=0`;

      if (editingUser) {
        // Update
        await updateUserProfile(editingUser.id, {
          name,
          email,
          phone,
          role,
          profileImage: finalProfileImage,
          qrCodeImage: finalQrCodeImage,
          upiId: finalUpiId,
          password: password || ""
        });
      } else {
        // Create - generate custom random UID since we are doing manual Crew adding
        const randomId = "u_" + Math.random().toString(36).substring(2, 9);
        await createUserProfile({
          id: randomId,
          name,
          email,
          phone,
          role,
          profileImage: finalProfileImage,
          qrCodeImage: finalQrCodeImage,
          upiId: finalUpiId,
          password: password || ""
        });
      }
      setShowModal(false);
    } catch (err: any) {
      setError(err.message || "Failed to save user profile.");
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (userId: string) => {
    if (window.confirm("Are you sure you want to remove this user from BrewSplit? This cannot be undone.")) {
      try {
        await deleteUserProfile(userId);
      } catch (err) {
        alert("Failed to delete user profile.");
      }
    }
  };

  // Filter & Search
  const filteredUsers = users.filter((u) => {
    const matchesSearch = u.name.toLowerCase().includes(search.toLowerCase()) || 
                          u.email.toLowerCase().includes(search.toLowerCase()) || 
                          u.phone.includes(search);
    const matchesRole = roleFilter === "all" || u.role === roleFilter;
    return matchesSearch && matchesRole;
  });

  const getRoleBadge = (role: UserRole) => {
    switch (role) {
      case "admin":
        return <span className="text-[10px] font-extrabold uppercase tracking-wider bg-red-500/10 border border-red-500/20 text-red-400 px-2.5 py-0.5 rounded-full">Admin</span>;
      case "manager":
        return <span className="text-[10px] font-extrabold uppercase tracking-wider bg-amber-500/10 border border-amber-500/20 text-amber-400 px-2.5 py-0.5 rounded-full">Manager</span>;
      default:
        return <span className="text-[10px] font-extrabold uppercase tracking-wider bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 px-2.5 py-0.5 rounded-full">Crew</span>;
    }
  };

  const isEditable = activeRole === "admin";

  return (
    <div className="space-y-6">
      {/* View Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <h2 className="text-xl font-bold text-slate-100 tracking-tight">Crew Directory</h2>
          <p className="text-slate-400 text-xs font-medium">Manage and view system users, payment configurations, and roles.</p>
        </div>
        {isEditable && (
          <button
            onClick={handleOpenAdd}
            className="flex items-center gap-1.5 px-4 py-2.5 bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-slate-950 font-bold rounded-xl text-xs tracking-wide shadow-md transition-all hover:scale-[1.02] cursor-pointer"
          >
            <Plus className="h-4 w-4" /> Add Crew Member
          </button>
        )}
      </div>

      {/* Filters Bar */}
      <div className="flex flex-col md:flex-row items-center gap-3 bg-[#0F172A] border border-slate-800 p-4 rounded-2xl shadow-md">
        <div className="relative flex-1 w-full">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-500" />
          <input
            type="text"
            placeholder="Search by name, email or phone..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full bg-slate-950 border border-slate-800/80 focus:border-amber-500/50 rounded-xl py-2 pl-11 pr-4 text-xs text-slate-200 placeholder:text-slate-600 focus:outline-none focus:ring-1 focus:ring-amber-500/30 transition-all"
          />
        </div>
        <div className="flex items-center gap-2 w-full md:w-auto">
          <Filter className="h-4 w-4 text-slate-500 shrink-0" />
          <select
            value={roleFilter}
            onChange={(e) => setRoleFilter(e.target.value)}
            className="w-full md:w-40 bg-slate-950 border border-slate-800/80 focus:border-amber-500/50 rounded-xl py-2 px-3 text-xs text-slate-300 focus:outline-none focus:ring-1 focus:ring-amber-500/30 transition-all appearance-none"
          >
            <option value="all">All Roles</option>
            <option value="admin">Admins</option>
            <option value="manager">Managers</option>
            <option value="crew">Crew Members</option>
          </select>
        </div>
      </div>

      {/* Grid List */}
      {filteredUsers.length === 0 ? (
        <div className="text-center py-12 bg-[#0F172A] border border-slate-800 border-dashed rounded-2xl">
          <UserPlus className="h-10 w-10 text-slate-600 mx-auto mb-3" />
          <p className="text-slate-400 text-sm font-semibold">No crew members found matching filters</p>
          <p className="text-slate-600 text-xs mt-1">Try refining your search or add a new user</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filteredUsers.map((user) => (
            <div 
              key={user.id} 
              className="bg-[#0F172A]/90 border border-slate-800/60 rounded-2xl p-5 shadow-lg relative hover:scale-[1.01] transition-all flex flex-col justify-between"
            >
              {/* Header card details */}
              <div>
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <img 
                      src={user.profileImage || `https://api.dicebear.com/7.x/bottts/svg?seed=${user.name}`} 
                      alt={user.name} 
                      className="h-12 w-12 rounded-full border border-slate-700 object-cover bg-slate-950"
                      referrerPolicy="no-referrer"
                    />
                    <div>
                      <h3 className="font-bold text-slate-200 text-sm leading-tight">{user.name}</h3>
                      <div className="mt-1 flex items-center gap-1.5">{getRoleBadge(user.role)}</div>
                    </div>
                  </div>

                  {/* Actions (Only Admin or Manager edit; Admin delete) */}
                  {isEditable && (
                    <div className="flex items-center gap-1.5 text-slate-400">
                      <button 
                        onClick={() => handleOpenEdit(user)}
                        className="hover:text-amber-500 p-1.5 bg-slate-950/40 rounded-lg hover:bg-slate-950 border border-transparent hover:border-slate-800 transition-colors cursor-pointer"
                        title="Edit Profile"
                      >
                        <Edit2 className="h-3.5 w-3.5" />
                      </button>
                      {activeRole === "admin" && (
                        deleteConfirmId === user.id ? (
                          <div className="flex items-center gap-1.5 bg-red-500/10 border border-red-500/20 px-2 py-0.5 rounded-lg animate-fade-in">
                            <button
                              onClick={async () => {
                                try {
                                  await deleteUserProfile(user.id);
                                } catch (err) {
                                  console.error(err);
                                } finally {
                                  setDeleteConfirmId(null);
                                }
                              }}
                              className="text-[10px] text-red-400 font-extrabold hover:text-red-300 transition-colors cursor-pointer"
                            >
                              Delete
                            </button>
                            <span className="text-[10px] text-slate-600 font-bold">|</span>
                            <button
                              onClick={() => setDeleteConfirmId(null)}
                              className="text-[10px] text-slate-400 font-extrabold hover:text-slate-300 transition-colors cursor-pointer"
                            >
                              Cancel
                            </button>
                          </div>
                        ) : (
                          <button 
                            onClick={() => setDeleteConfirmId(user.id)}
                            disabled={currentUserProfile?.id === user.id}
                            className="hover:text-red-500 p-1.5 bg-slate-950/40 rounded-lg hover:bg-slate-950 border border-transparent hover:border-slate-800 hover:disabled:text-slate-600 transition-colors cursor-pointer disabled:opacity-30"
                            title="Delete Profile"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        )
                      )}
                    </div>
                  )}
                </div>

                {/* Body details */}
                <div className="mt-5 space-y-2 text-xs font-semibold text-slate-400">
                  <div className="flex items-center gap-2">
                    <Mail className="h-3.5 w-3.5 text-slate-500 shrink-0" />
                    <span className="truncate text-slate-300">{user.email}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Phone className="h-3.5 w-3.5 text-slate-500 shrink-0" />
                    <span className="text-slate-300">{user.phone || "Not Specified"}</span>
                  </div>
                </div>
              </div>

              {/* UPI QR Badge footer */}
              <div className="mt-5 pt-4 border-t border-slate-800/80 flex items-center justify-between">
                <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider flex items-center gap-1">
                  <CreditCard className="h-3 w-3" /> QR Settlement Set
                </span>
                {user.qrCodeImage ? (
                  <div className="group/qr relative">
                    <div className="flex items-center gap-1 text-xs text-amber-500 font-bold cursor-pointer hover:text-amber-400">
                      <QrCode className="h-3.5 w-3.5" /> View QR
                    </div>
                    {/* Hover tooltip for quick QR review */}
                    <div className="absolute right-0 bottom-6 z-20 hidden group-hover/qr:block bg-slate-950 border border-slate-800 p-3 rounded-xl shadow-2xl w-40 text-center">
                      <img src={user.qrCodeImage} alt="QR Code" className="w-full h-auto rounded border border-slate-800 mb-2" referrerPolicy="no-referrer" />
                      <span className="text-[9px] text-slate-400 font-bold truncate block">{user.name}'s QR</span>
                    </div>
                  </div>
                ) : (
                  <span className="text-[10px] text-slate-600 italic">None Set</span>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* User Add/Edit Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <div className="bg-[#0F172A] border border-slate-800 rounded-2xl w-full max-w-md overflow-hidden shadow-2xl">
            {/* Modal Header */}
            <div className="flex items-center justify-between border-b border-slate-800 p-4">
              <h3 className="font-bold text-slate-100 text-sm tracking-wide">
                {editingUser ? `Edit ${editingUser.name}` : "Add Crew Member"}
              </h3>
              <button 
                onClick={() => setShowModal(false)}
                className="text-slate-400 hover:text-slate-200 transition-colors"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Modal Form */}
            <form onSubmit={handleSubmit} className="p-5 space-y-4 max-h-[80vh] overflow-y-auto custom-scrollbar">
              {error && (
                <div className="p-3 bg-red-500/10 border border-red-500/20 text-red-400 text-xs rounded-lg font-medium">
                  {error}
                </div>
              )}

              {/* Name */}
              <div className="space-y-1">
                <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Full Name *</label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Sameer Malhotra"
                  className="w-full bg-slate-950 border border-slate-800/80 focus:border-amber-500/50 rounded-xl py-2.5 px-3.5 text-xs text-slate-200 focus:outline-none"
                />
              </div>

              {/* Email */}
              <div className="space-y-1">
                <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Email Address *</label>
                <input
                  type="email"
                  required
                  disabled={!!editingUser}
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="e.g. sameer@brewsplit.io"
                  className="w-full bg-slate-950 border border-slate-800/80 focus:border-amber-500/50 rounded-xl py-2.5 px-3.5 text-xs text-slate-200 focus:outline-none disabled:opacity-40"
                />
              </div>

              {/* Phone */}
              <div className="space-y-1">
                <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Phone Number</label>
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="e.g. +91 98765 43210"
                  className="w-full bg-slate-950 border border-slate-800/80 focus:border-amber-500/50 rounded-xl py-2.5 px-3.5 text-xs text-slate-200 focus:outline-none"
                />
              </div>

              {/* Role */}
              <div className="space-y-1">
                <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Role</label>
                {(currentUserProfile?.role === "admin" || activeRole === "admin") ? (
                  <select
                    value={role}
                    onChange={(e) => setRole(e.target.value as UserRole)}
                    className="w-full bg-slate-950 border border-slate-800/80 focus:border-amber-500/50 rounded-xl py-2.5 px-3.5 text-xs text-slate-300 focus:outline-none"
                  >
                    <option value="crew">Crew Member (Dashboard & settlements only)</option>
                    <option value="manager">Manager (Add Purchases/Consumption & reports)</option>
                    <option value="admin">Admin (Full operations control & settings)</option>
                  </select>
                ) : (
                  <div className="w-full bg-slate-950/40 border border-slate-900 rounded-xl py-2.5 px-3.5 text-xs text-slate-400 select-none">
                    <span className="uppercase font-bold tracking-wide text-slate-500">{role}</span>
                  </div>
                )}
              </div>

              {/* Optional Login Password */}
              <div className="space-y-1">
                <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1">
                  <Lock className="h-3 w-3 text-amber-500" /> Assign Direct Password
                </label>
                <input
                  type="text"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Direct login password (e.g. secret123)"
                  className="w-full bg-slate-950 border border-slate-800/80 focus:border-amber-500/50 rounded-xl py-2.5 px-3.5 text-xs text-slate-200 focus:outline-none"
                />
                <p className="text-[9px] text-slate-500 leading-normal font-semibold">
                  Allows direct email + password login. Leaving it empty requires Google Auth or Sandbox profiles.
                </p>
              </div>

              {/* Profile Photo Upload */}
              <div className="space-y-2 border-t border-slate-800/50 pt-3">
                <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Profile Photo</label>
                <div className="flex items-center gap-3 bg-slate-950/40 p-3 rounded-xl border border-slate-800/80">
                  <div className="h-12 w-12 rounded-full border border-slate-800 bg-slate-950 flex items-center justify-center shrink-0 overflow-hidden">
                    {photoPreview ? (
                      <img src={photoPreview} alt="Avatar" className="h-full w-full object-cover" referrerPolicy="no-referrer" />
                    ) : (
                      <UserPlus className="h-5 w-5 text-slate-600" />
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <label className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-slate-850 hover:bg-slate-800 border border-slate-700/80 rounded-lg text-[10px] font-bold text-slate-300 cursor-pointer transition-colors">
                      <Upload className="h-3 w-3" /> Select Image
                      <input 
                        type="file" 
                        accept="image/*" 
                        onChange={(e) => handleImageUpload(e, "profile")} 
                        className="hidden" 
                      />
                    </label>
                    <p className="text-[9px] text-slate-500 mt-1">Converts to optimized Base64 in document</p>
                  </div>
                </div>
              </div>

              {/* UPI ID Input */}
              <div className="space-y-1 border-t border-slate-800/50 pt-3 pb-2">
                <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1">
                  <CreditCard className="h-3.5 w-3.5 text-amber-500" /> UPI ID
                </label>
                <input
                  type="text"
                  value={upiId}
                  onChange={(e) => {
                    const val = e.target.value;
                    setUpiId(val);
                    if (val) {
                      setQrPreview(`https://api.qrserver.com/v1/create-qr-code/?size=300x300&data=upi://pay?pa=${encodeURIComponent(val)}&pn=${encodeURIComponent(name || "Crew")}&am=0`);
                    } else {
                      setQrPreview("");
                    }
                  }}
                  placeholder="e.g. sameer@okaxis or 9876543210@upi"
                  className="w-full bg-slate-950 border border-slate-800/80 focus:border-amber-500/50 rounded-xl py-2.5 px-3.5 text-xs text-slate-200 focus:outline-none"
                />
                <p className="text-[9px] text-slate-500 mt-1 leading-normal">
                  Dedicated UPI payment address. If left blank, we will default to "{email ? email.split("@")[0] : "username"}@upi".
                </p>
                {upiId && (
                  <div className="mt-2.5 flex items-center gap-3 bg-slate-950/40 p-2.5 rounded-xl border border-slate-900 animate-fade-in">
                    <div className="h-10 w-10 bg-white p-0.5 rounded overflow-hidden shrink-0">
                      <img 
                        src={`https://api.qrserver.com/v1/create-qr-code/?size=150x150&data=upi://pay?pa=${encodeURIComponent(upiId)}&pn=${encodeURIComponent(name || "Crew")}&am=0`} 
                        alt="Dynamic QR Preview" 
                        className="h-full w-full object-contain" 
                        referrerPolicy="no-referrer" 
                      />
                    </div>
                    <div>
                      <p className="text-[10px] text-emerald-400 font-extrabold">QR Generated Successfully</p>
                      <p className="text-[9px] text-slate-500 font-medium font-mono truncate max-w-[240px]">{upiId}</p>
                    </div>
                  </div>
                )}
              </div>

              {/* Actions Footer */}
              <div className="border-t border-slate-800/80 pt-4 flex gap-3">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="flex-1 py-2 bg-slate-950 border border-slate-800 hover:bg-slate-900 text-slate-300 font-bold rounded-xl text-xs transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={loading}
                  className="flex-1 py-2 bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-slate-950 font-bold rounded-xl text-xs transition-colors flex items-center justify-center gap-1.5 cursor-pointer shadow-lg shadow-amber-500/5 disabled:opacity-50"
                >
                  {loading && <Loader2 className="h-4 w-4 animate-spin" />}
                  {editingUser ? "Save Changes" : "Create User"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
