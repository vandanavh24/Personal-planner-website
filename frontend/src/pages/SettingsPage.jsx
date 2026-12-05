import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Camera,
  KeyRound,
  LogOut,
  Monitor,
  Moon,
  Save,
  Sun,
  Trash2,
  User as UserIcon,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { useTheme } from "../context/ThemeContext";
import { authApi, userApi } from "../api/services";
import { getErrorMessage, resolveAssetUrl } from "../api/client";
import {
  AlertBanner,
  Button,
  Card,
  Input,
  Modal,
  Select,
  ToggleSwitch,
} from "../components/common/UI";

export default function SettingsPage() {
  const { user, setUser, logout } = useAuth();
  const { theme, setTheme } = useTheme();
  const navigate = useNavigate();

  const [profileForm, setProfileForm] = useState({
    name: "",
    email: "",
  });
  const [notifPrefs, setNotifPrefs] = useState({
    taskReminders: true,
    eventReminders: true,
    overdueAlerts: true,
    reminderLeadMinutes: 60,
  });

  const [pwdForm, setPwdForm] = useState({
    currentPassword: "",
    newPassword: "",
    confirmPassword: "",
  });

  const [savingProfile, setSavingProfile] = useState(false);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [savingPrefs, setSavingPrefs] = useState(false);
  const [savingPwd, setSavingPwd] = useState(false);

  const [feedback, setFeedback] = useState({ type: "", message: "" });
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [deletePassword, setDeletePassword] = useState("");
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    if (user) {
      setProfileForm({
        name: user.name || "",
        email: user.email || "",
      });
      if (user.notificationPreferences) {
        setNotifPrefs({
          taskReminders: user.notificationPreferences.taskReminders ?? true,
          eventReminders: user.notificationPreferences.eventReminders ?? true,
          overdueAlerts: user.notificationPreferences.overdueAlerts ?? true,
          reminderLeadMinutes: user.notificationPreferences.reminderLeadMinutes ?? 60,
        });
      }
    }
  }, [user]);

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setSavingProfile(true);
    setFeedback({ type: "", message: "" });
    try {
      const res = await userApi.updateProfile({
        name: profileForm.name.trim(),
        email: profileForm.email.trim(),
      });
      setUser(res.user);
      setFeedback({ type: "success", message: "Profile details updated." });
    } catch (err) {
      setFeedback({ type: "error", message: getErrorMessage(err) });
    } finally {
      setSavingProfile(false);
    }
  };

  const handleAvatarChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingAvatar(true);
    setFeedback({ type: "", message: "" });
    try {
      const res = await userApi.uploadAvatar(file);
      setUser(res.user);
      setFeedback({ type: "success", message: "Profile picture updated." });
    } catch (err) {
      setFeedback({ type: "error", message: getErrorMessage(err, "Failed to upload avatar.") });
    } finally {
      setUploadingAvatar(false);
      e.target.value = "";
    }
  };

  const handleThemeChange = async (nextTheme) => {
    setTheme(nextTheme);
    try {
      const res = await userApi.updateProfile({ themePreference: nextTheme });
      setUser(res.user);
    } catch {
      // Theme still persisted in localStorage
    }
  };

  const handleSaveNotifications = async (e) => {
    e.preventDefault();
    setSavingPrefs(true);
    setFeedback({ type: "", message: "" });
    try {
      const res = await userApi.updateProfile({
        notificationPreferences: {
          ...notifPrefs,
          reminderLeadMinutes: Number(notifPrefs.reminderLeadMinutes),
        },
      });
      setUser(res.user);
      setFeedback({ type: "success", message: "Notification preferences saved." });
    } catch (err) {
      setFeedback({ type: "error", message: getErrorMessage(err) });
    } finally {
      setSavingPrefs(false);
    }
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    setFeedback({ type: "", message: "" });
    if (pwdForm.newPassword.length < 8) {
      setFeedback({ type: "error", message: "New password must be at least 8 characters." });
      return;
    }
    if (pwdForm.newPassword !== pwdForm.confirmPassword) {
      setFeedback({ type: "error", message: "New passwords do not match." });
      return;
    }

    setSavingPwd(true);
    try {
      await authApi.changePassword({
        currentPassword: pwdForm.currentPassword,
        newPassword: pwdForm.newPassword,
      });
      setPwdForm({ currentPassword: "", newPassword: "", confirmPassword: "" });
      setFeedback({ type: "success", message: "Password changed successfully." });
    } catch (err) {
      setFeedback({ type: "error", message: getErrorMessage(err) });
    } finally {
      setSavingPwd(false);
    }
  };

  const handleLogout = async () => {
    await logout();
    navigate("/login");
  };

  const handleDeleteAccount = async (e) => {
    e.preventDefault();
    setDeleting(true);
    try {
      await userApi.deleteAccount(deletePassword);
      await logout();
      navigate("/register");
    } catch (err) {
      setFeedback({ type: "error", message: getErrorMessage(err) });
      setDeleteModalOpen(false);
    } finally {
      setDeleting(false);
    }
  };

  const avatarSrc = resolveAssetUrl(user?.avatarUrl);
  const initials = (user?.name || "U")
    .split(" ")
    .map((p) => p[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <h2 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
          Profile &amp; Settings
        </h2>
        <p className="text-sm text-slate-500 dark:text-slate-400">
          Manage your account details, theme, reminder preferences, and security.
        </p>
      </div>

      <AlertBanner
        type={feedback.type || "error"}
        message={feedback.message}
        onDismiss={() => setFeedback({ type: "", message: "" })}
      />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Profile Card */}
        <Card className="p-6">
          <div className="mb-6 flex items-center gap-4 border-b border-slate-100 pb-5 dark:border-slate-800">
            <div className="relative">
              {avatarSrc ? (
                <img
                  src={avatarSrc}
                  alt={user?.name}
                  className="h-20 w-20 rounded-2xl object-cover ring-2 ring-indigo-500/25"
                />
              ) : (
                <div className="flex h-20 w-20 items-center justify-center rounded-2xl bg-gradient-to-br from-indigo-600 to-violet-600 text-2xl font-bold text-white shadow-sm">
                  {initials}
                </div>
              )}
              <label className="absolute -bottom-1.5 -right-1.5 flex h-8 w-8 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-700 shadow-sm transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 cursor-pointer">
                <Camera className="h-4 w-4" />
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp,image/gif"
                  onChange={handleAvatarChange}
                  disabled={uploadingAvatar}
                  className="hidden"
                />
              </label>
            </div>
            <div>
              <h3 className="font-display text-lg font-bold text-slate-900 dark:text-white">
                {user?.name}
              </h3>
              <p className="text-sm text-slate-500 dark:text-slate-400">{user?.email}</p>
              <p className="mt-1 text-xs text-slate-400">
                {uploadingAvatar ? "Uploading picture..." : "JPG, PNG, WebP or GIF up to 2MB"}
              </p>
            </div>
          </div>

          <form onSubmit={handleSaveProfile} className="space-y-4">
            <Input
              label="Full Name"
              value={profileForm.name}
              onChange={(e) => setProfileForm({ ...profileForm, name: e.target.value })}
              required
            />
            <Input
              label="Email Address"
              type="email"
              value={profileForm.email}
              onChange={(e) => setProfileForm({ ...profileForm, email: e.target.value })}
              required
            />
            <Button type="submit" loading={savingProfile}>
              <Save className="h-4 w-4" />
              Save Profile
            </Button>
          </form>
        </Card>

        {/* Appearance & Notification Preferences */}
        <div className="space-y-6">
          <Card className="p-6">
            <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">
              Appearance
            </h3>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Choose how Planora looks on your device.
            </p>
            <div className="mt-4 grid grid-cols-3 gap-3">
              {[
                { id: "light", label: "Light", icon: Sun },
                { id: "dark", label: "Dark", icon: Moon },
                { id: "system", label: "System", icon: Monitor },
              ].map(({ id, label, icon: Icon }) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => handleThemeChange(id)}
                  className={`flex flex-col items-center gap-2 rounded-xl border p-3.5 text-sm font-semibold transition cursor-pointer ${
                    theme === id
                      ? "border-indigo-600 bg-indigo-50 text-indigo-700 ring-1 ring-indigo-600/20 dark:border-indigo-400 dark:bg-indigo-500/15 dark:text-indigo-300"
                      : "border-slate-200 text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                  }`}
                >
                  <Icon className="h-5 w-5" />
                  {label}
                </button>
              ))}
            </div>
          </Card>

          <Card className="p-6">
            <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">
              Notification Preferences
            </h3>
            <form onSubmit={handleSaveNotifications} className="mt-4 space-y-3">
              <ToggleSwitch
                label="Upcoming task reminders"
                description="Notify before task due dates"
                checked={notifPrefs.taskReminders}
                onChange={(val) => setNotifPrefs({ ...notifPrefs, taskReminders: val })}
              />
              <ToggleSwitch
                label="Calendar event reminders"
                description="Alert prior to scheduled events"
                checked={notifPrefs.eventReminders}
                onChange={(val) => setNotifPrefs({ ...notifPrefs, eventReminders: val })}
              />
              <ToggleSwitch
                label="Overdue task alerts"
                description="Highlight past-due tasks daily"
                checked={notifPrefs.overdueAlerts}
                onChange={(val) => setNotifPrefs({ ...notifPrefs, overdueAlerts: val })}
              />

              <Select
                label="Reminder Lead Time"
                value={notifPrefs.reminderLeadMinutes}
                onChange={(e) =>
                  setNotifPrefs({
                    ...notifPrefs,
                    reminderLeadMinutes: Number(e.target.value),
                  })
                }
              >
                <option value={15}>15 minutes before</option>
                <option value={30}>30 minutes before</option>
                <option value={60}>1 hour before</option>
                <option value={120}>2 hours before</option>
                <option value={1440}>24 hours before</option>
              </Select>

              <Button type="submit" loading={savingPrefs} variant="secondary">
                Save Preferences
              </Button>
            </form>
          </Card>
        </div>

        {/* Change Password */}
        <Card className="p-6">
          <div className="mb-4 flex items-center gap-2">
            <KeyRound className="h-5 w-5 text-indigo-600 dark:text-indigo-400" />
            <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">
              Change Password
            </h3>
          </div>
          <form onSubmit={handleChangePassword} className="space-y-4">
            <Input
              label="Current Password"
              type="password"
              value={pwdForm.currentPassword}
              onChange={(e) => setPwdForm({ ...pwdForm, currentPassword: e.target.value })}
              required
            />
            <Input
              label="New Password"
              type="password"
              placeholder="At least 8 characters"
              value={pwdForm.newPassword}
              onChange={(e) => setPwdForm({ ...pwdForm, newPassword: e.target.value })}
              required
            />
            <Input
              label="Confirm New Password"
              type="password"
              value={pwdForm.confirmPassword}
              onChange={(e) => setPwdForm({ ...pwdForm, confirmPassword: e.target.value })}
              required
            />
            <Button type="submit" loading={savingPwd}>
              Update Password
            </Button>
          </form>
        </Card>

        {/* Session & Danger Zone */}
        <Card className="flex flex-col justify-between border-rose-200/70 p-6 dark:border-rose-950/60">
          <div>
            <div className="mb-2 flex items-center gap-2">
              <UserIcon className="h-5 w-5 text-slate-500" />
              <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">
                Session &amp; Account Control
              </h3>
            </div>
            <p className="text-sm text-slate-500 dark:text-slate-400">
              Sign out of your current session or permanently delete your account and all
              associated planner data.
            </p>
          </div>

          <div className="mt-6 flex flex-wrap gap-3">
            <Button variant="secondary" onClick={handleLogout}>
              <LogOut className="h-4 w-4" />
              Sign Out
            </Button>
            <Button variant="danger" onClick={() => setDeleteModalOpen(true)}>
              <Trash2 className="h-4 w-4" />
              Delete Account
            </Button>
          </div>
        </Card>
      </div>

      {/* Delete Account Modal */}
      <Modal
        open={deleteModalOpen}
        onClose={() => setDeleteModalOpen(false)}
        title="Delete Account Permanently"
      >
        <form onSubmit={handleDeleteAccount} className="space-y-4">
          <p className="text-sm text-slate-600 dark:text-slate-300">
            This action permanently deletes your profile, tasks, events, habits, goals, and
            notifications. Enter your password to confirm.
          </p>
          <Input
            label="Confirm Password"
            type="password"
            value={deletePassword}
            onChange={(e) => setDeletePassword(e.target.value)}
            required
          />
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setDeleteModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="danger" loading={deleting}>
              Permanently Delete
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
