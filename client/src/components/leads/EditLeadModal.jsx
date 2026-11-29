
import { useEffect, useState } from "react";
import { X, Save, LoaderCircle } from "lucide-react";

const initialFormData = {
  customerName: "",
  email: "",
  phone: "",
  requirement: "",
  category: "",
};

function EditLeadModal({
  lead,
  onClose,
  onSave,
  saving = false,
  error = "",
}) {
  const [formData, setFormData] = useState(initialFormData);

  useEffect(() => {
    if (lead) {
      setFormData({
        customerName: lead.customerName || "",
        email: lead.email || "",
        phone: lead.phone || "",
        requirement: lead.requirement || "",
        category: lead.category || "",
      });
    }
  }, [lead]);

  const handleChange = (e) => {
    const { name, value } = e.target;

    setFormData((previous) => ({
      ...previous,
      [name]: value,
    }));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    onSave(formData);
  };

  if (!lead) return null;

  const inputClass =
    "w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-700 outline-none transition placeholder:text-slate-400 focus:border-blue-400 focus:ring-2 focus:ring-blue-100";

  const labelClass =
    "mb-2 block text-sm font-medium text-slate-600";

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-sm">
      <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white shadow-2xl">
        {/* Header */}
        <div className="sticky top-0 flex items-center justify-between border-b border-slate-100 bg-white px-6 py-5">
          <div>
            <h2 className="text-lg font-bold text-slate-800">
              Edit Lead
            </h2>
            <p className="mt-1 text-xs text-slate-400">
              Update customer and project information
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            className="rounded-lg p-2 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 disabled:opacity-50"
          >
            <X size={20} />
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="space-y-5 p-6">
          <div>
            <label className={labelClass}>
              Customer Name
            </label>
            <input
              type="text"
              name="customerName"
              value={formData.customerName}
              onChange={handleChange}
              placeholder="Enter customer name"
              className={inputClass}
              required
            />
          </div>

          <div className="grid gap-5 sm:grid-cols-2">
            <div>
              <label className={labelClass}>
                Email Address
              </label>
              <input
                type="email"
                name="email"
                value={formData.email}
                onChange={handleChange}
                placeholder="customer@example.com"
                className={inputClass}
                required
              />
            </div>

            <div>
              <label className={labelClass}>
                Phone Number
              </label>
              <input
                type="tel"
                name="phone"
                value={formData.phone}
                onChange={handleChange}
                placeholder="Enter phone number"
                className={inputClass}
              />
            </div>
          </div>

          <div>
            <label className={labelClass}>
              Project Category
            </label>
            <select
              name="category"
              value={formData.category}
              onChange={handleChange}
              className={inputClass}
            >
              <option value="">Select category</option>
              <option value="Website Development">
                Website Development
              </option>
              <option value="Ecommerce">
                Ecommerce
              </option>
              <option value="CRM">
                CRM
              </option>
              <option value="ERP">
                ERP
              </option>
              <option value="Mobile App">
                Mobile App
              </option>
              <option value="Other">
                Other
              </option>
            </select>
          </div>

          <div>
            <label className={labelClass}>
              Project Requirement
            </label>
            <textarea
              name="requirement"
              value={formData.requirement}
              onChange={handleChange}
              placeholder="Describe the customer's project requirement..."
              rows={5}
              className={`${inputClass} resize-none`}
              required
            />
          </div>

          {/* Actions */}
          <div className="flex justify-end gap-3 border-t border-slate-100 pt-5">
            <button
              type="button"
              onClick={onClose}
              disabled={saving}
              className="rounded-xl border border-slate-200 px-5 py-2.5 text-sm font-semibold text-slate-600 transition hover:bg-slate-50 disabled:opacity-50"
            >
              Cancel
            </button>

            <button
              type="submit"
              disabled={saving}
              className="flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {saving ? (
                <LoaderCircle size={16} className="animate-spin" />
              ) : (
                <Save size={16} />
              )}

              {saving ? "Saving..." : "Save Changes"}
            </button>
          </div>
        </form>

        {error && (
  <div className="mb-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-600">
    {error}
  </div>
)}
      </div>
    </div>
  );
}

export default EditLeadModal;
