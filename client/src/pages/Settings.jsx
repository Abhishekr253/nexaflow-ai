
import { useState } from "react";
import {
  Settings as SettingsIcon,
  Building2,
  Bell,
  BrainCircuit,
  ShieldCheck,
  Save,
  RotateCcw,
  Info,
} from "lucide-react";

function Settings() {
  const [workspace, setWorkspace] = useState({
    name: "NexaFlow AI",
    email: "livkart.offizial@gmail.com",
    description: "AI-powered lead intelligence and automation platform",
  });

  const [preferences, setPreferences] = useState({
    highPriority: true,
    mediumPriority: false,
    newLead: true,
    aiClassification: true,
    emailNotifications: true,
  });

  const [saved, setSaved] = useState(false);

  const updatePreference = (key) => {
    setPreferences((previous) => ({
      ...previous,
      [key]: !previous[key],
    }));

    setSaved(false);
  };

  const handleSave = () => {
    // Frontend-only for now. Persistent settings will be added later.
    setSaved(true);
  };

  const handleReset = () => {
    setWorkspace({
      name: "NexaFlow AI",
      email: "livkart.offizial@gmail.com",
      description: "AI-powered lead intelligence and automation platform",
    });

    setPreferences({
      highPriority: true,
      mediumPriority: false,
      newLead: true,
      aiClassification: true,
      emailNotifications: true,
    });

    setSaved(false);
  };

  const Toggle = ({ checked, onChange }) => (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={onChange}
      className={`relative h-6 w-11 shrink-0 rounded-full transition ${
        checked ? "bg-blue-600" : "bg-slate-300"
      }`}
    >
      <span
        className={`absolute top-1 h-4 w-4 rounded-full bg-white shadow transition-all ${
          checked ? "left-6" : "left-1"
        }`}
      />
    </button>
  );

  return (
    <div className="space-y-7">

      {/* Heading */}
      <section>
        <p className="mb-2 text-sm font-semibold text-blue-600">
          WORKSPACE CONFIGURATION
        </p>

        <h2 className="text-2xl font-bold text-slate-900 sm:text-3xl">
          Settings
        </h2>

        <p className="mt-2 text-sm text-slate-500">
          Configure your NexaFlow AI workspace and preferences.
        </p>
      </section>

      {/* Workspace */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="mb-6 flex items-center gap-3">
          <div className="rounded-xl bg-blue-50 p-3 text-blue-600">
            <Building2 size={21} />
          </div>

          <div>
            <h3 className="font-bold text-slate-900">
              Workspace Information
            </h3>
            <p className="text-xs text-slate-400">
              Basic details about your workspace
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
          <div>
            <label className="mb-2 block text-sm font-medium text-slate-600">
              Workspace Name
            </label>

            <input
              value={workspace.name}
              onChange={(e) => {
                setWorkspace({ ...workspace, name: e.target.value });
                setSaved(false);
              }}
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-100"
            />
          </div>

          <div>
            <label className="mb-2 block text-sm font-medium text-slate-600">
              Workspace Email
            </label>

            <input
              type="email"
              value={workspace.email}
              onChange={(e) => {
                setWorkspace({ ...workspace, email: e.target.value });
                setSaved(false);
              }}
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-100"
            />
          </div>

          <div className="md:col-span-2">
            <label className="mb-2 block text-sm font-medium text-slate-600">
              Workspace Description
            </label>

            <textarea
              rows={3}
              value={workspace.description}
              onChange={(e) => {
                setWorkspace({
                  ...workspace,
                  description: e.target.value,
                });
                setSaved(false);
              }}
              className="w-full resize-none rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-100"
            />
          </div>
        </div>
      </section>

      {/* Notification Preferences */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="mb-6 flex items-center gap-3">
          <div className="rounded-xl bg-purple-50 p-3 text-purple-600">
            <Bell size={21} />
          </div>

          <div>
            <h3 className="font-bold text-slate-900">
              Notification Preferences
            </h3>
            <p className="text-xs text-slate-400">
              Choose which events you want to receive notifications for
            </p>
          </div>
        </div>

        <div className="divide-y divide-slate-100">
          {[
            {
              key: "highPriority",
              title: "High-priority leads",
              description: "Receive alerts when AI identifies a high-priority lead.",
            },
            {
              key: "mediumPriority",
              title: "Medium-priority leads",
              description: "Receive updates when a lead needs further evaluation.",
            },
            {
              key: "newLead",
              title: "New lead received",
              description: "Get notified whenever a new lead enters the system.",
            },
            {
              key: "emailNotifications",
              title: "Email notifications",
              description: "Enable email notification preferences.",
            },
          ].map((item) => (
            <div
              key={item.key}
              className="flex items-center justify-between gap-4 py-5"
            >
              <div>
                <h4 className="text-sm font-semibold text-slate-800">
                  {item.title}
                </h4>
                <p className="mt-1 text-xs leading-5 text-slate-400">
                  {item.description}
                </p>
              </div>

              <Toggle
                checked={preferences[item.key]}
                onChange={() => updatePreference(item.key)}
              />
            </div>
          ))}
        </div>
      </section>

      {/* AI Preferences */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="mb-6 flex items-center gap-3">
          <div className="rounded-xl bg-indigo-50 p-3 text-indigo-600">
            <BrainCircuit size={21} />
          </div>

          <div>
            <h3 className="font-bold text-slate-900">
              AI Configuration
            </h3>
            <p className="text-xs text-slate-400">
              Configure AI-related workspace preferences
            </p>
          </div>
        </div>

        <div className="flex items-center justify-between gap-4 py-3">
          <div>
            <h4 className="text-sm font-semibold text-slate-800">
              AI Lead Classification
            </h4>
            <p className="mt-1 text-xs leading-5 text-slate-400">
              Enable the classification preference for this workspace.
            </p>
          </div>

          <Toggle
            checked={preferences.aiClassification}
            onChange={() => updatePreference("aiClassification")}
          />
        </div>

        <div className="mt-5 rounded-xl bg-blue-50 p-4">
          <div className="flex items-center gap-2">
            <Info size={17} className="text-blue-600" />
            <p className="text-sm font-semibold text-blue-800">
              AI Provider: Google Gemini
            </p>
          </div>

          <p className="mt-2 text-xs leading-5 text-blue-700">
            Your current n8n workflow handles AI classification.
            These dashboard preferences do not modify the actual
            Gemini workflow yet.
          </p>
        </div>
      </section>

      {/* System Information */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="mb-5 flex items-center gap-3">
          <div className="rounded-xl bg-green-50 p-3 text-green-600">
            <ShieldCheck size={21} />
          </div>

          <div>
            <h3 className="font-bold text-slate-900">
              System Information
            </h3>
            <p className="text-xs text-slate-400">
              Current platform configuration
            </p>
          </div>
        </div>

        <div className="divide-y divide-slate-100">
          {[
            ["Application", "NexaFlow AI"],
            ["Frontend", "React + Vite + Tailwind CSS"],
            ["Backend", "Node.js + Express"],
            ["Database", "MongoDB"],
            ["Automation", "n8n"],
            ["AI Provider", "Google Gemini"],
          ].map(([label, value]) => (
            <div
              key={label}
              className="flex flex-wrap justify-between gap-2 py-4"
            >
              <span className="text-sm text-slate-500">{label}</span>
              <span className="text-sm font-semibold text-slate-800">
                {value}
              </span>
            </div>
          ))}
        </div>
      </section>

      {/* Actions */}
      <section className="flex flex-wrap justify-end gap-3">
        <button
          onClick={handleReset}
          className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-5 py-3 text-sm font-semibold text-slate-600 hover:bg-slate-50"
        >
          <RotateCcw size={16} />
          Reset
        </button>

        <button
          onClick={handleSave}
          className="flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-3 text-sm font-semibold text-white shadow-sm hover:bg-blue-700"
        >
          <Save size={16} />
          Save Changes
        </button>
      </section>

      {saved && (
        <p className="text-right text-sm font-medium text-green-600">
          Changes applied in this session. Persistent settings are not connected yet.
        </p>
      )}

    </div>
  );
}

export default Settings;
