
import {
  Webhook,
  Database,
  BrainCircuit,
  Mail,
  Workflow,
  CheckCircle2,
  ExternalLink,
  Plug,
  ShieldCheck,
} from "lucide-react";

const integrations = [
  {
    name: "n8n",
    category: "Workflow Automation",
    description: "Orchestrates lead capture, duplicate detection, AI processing and notifications.",
    icon: Workflow,
    color: "bg-orange-50 text-orange-600",
    status: "Configured",
    url: "http://localhost:5678",
  },
  {
    name: "MongoDB",
    category: "Database",
    description: "Stores incoming leads and their AI-generated classification details.",
    icon: Database,
    color: "bg-green-50 text-green-600",
    status: "Connected",
  },
  {
    name: "Google Gemini",
    category: "Artificial Intelligence",
    description: "Analyses customer requirements and classifies lead priority and intent.",
    icon: BrainCircuit,
    color: "bg-blue-50 text-blue-600",
    status: "Configured",
  },
  {
    name: "Gmail",
    category: "Email Notifications",
    description: "Delivers email notifications when high-priority leads are identified.",
    icon: Mail,
    color: "bg-red-50 text-red-600",
    status: "Connected",
  },
  {
    name: "Lead Webhook",
    category: "Incoming Data",
    description: "Accepts lead submissions from websites and external applications.",
    icon: Webhook,
    color: "bg-purple-50 text-purple-600",
    status: "Configured",
  },
];

function Integrations() {
  const openIntegration = (integration) => {
    if (integration.url) {
      window.open(integration.url, "_blank", "noopener,noreferrer");
    }
  };

  return (
    <div className="space-y-7">

      {/* Heading */}
      <section>
        <p className="mb-2 text-sm font-semibold text-blue-600">
          CONNECTED SERVICES
        </p>

        <h2 className="text-2xl font-bold text-slate-900 sm:text-3xl">
          Integrations
        </h2>

        <p className="mt-2 text-sm text-slate-500">
          Manage the external services powering your NexaFlow AI platform.
        </p>
      </section>

      {/* Summary */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <p className="text-sm text-slate-500">Total Integrations</p>
          <h3 className="mt-3 text-3xl font-bold text-slate-900">
            {integrations.length}
          </h3>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <p className="text-sm text-slate-500">Connected</p>
          <h3 className="mt-3 text-3xl font-bold text-green-600">
            {integrations.filter((item) => item.status === "Connected").length}
          </h3>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <p className="text-sm text-slate-500">Configured</p>
          <h3 className="mt-3 text-3xl font-bold text-blue-600">
            {integrations.filter((item) => item.status === "Configured").length}
          </h3>
        </div>
      </section>

      {/* Integration Cards */}
      <section>
        <div className="mb-5 flex items-center gap-2">
          <Plug size={19} className="text-slate-500" />
          <h3 className="font-bold text-slate-900">
            Your Integrations
          </h3>
        </div>

        <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
          {integrations.map((integration) => {
            const Icon = integration.icon;

            return (
              <div
                key={integration.name}
                className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm transition hover:-translate-y-1 hover:shadow-md"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className={`rounded-xl p-3 ${integration.color}`}>
                    <Icon size={24} />
                  </div>

                  <span
                    className={`flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold ${
                      integration.status === "Connected"
                        ? "bg-green-50 text-green-700"
                        : "bg-blue-50 text-blue-700"
                    }`}
                  >
                    <CheckCircle2 size={13} />
                    {integration.status}
                  </span>
                </div>

                <div className="mt-5">
                  <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                    {integration.category}
                  </p>

                  <h4 className="mt-2 text-lg font-bold text-slate-900">
                    {integration.name}
                  </h4>

                  <p className="mt-2 min-h-12 text-sm leading-6 text-slate-500">
                    {integration.description}
                  </p>
                </div>

                {integration.url && (
                  <button
                    onClick={() => openIntegration(integration)}
                    className="mt-5 flex items-center gap-2 text-sm font-semibold text-blue-600 hover:text-blue-800"
                  >
                    Open service
                    <ExternalLink size={15} />
                  </button>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* Security Note */}
      <section className="flex items-start gap-3 rounded-2xl border border-green-100 bg-green-50 p-5">
        <ShieldCheck size={21} className="mt-0.5 shrink-0 text-green-600" />

        <div>
          <h4 className="font-semibold text-green-800">
            Integration Security
          </h4>
          <p className="mt-1 text-sm leading-6 text-green-700">
            Credentials are managed through the respective backend and
            automation configurations. This dashboard does not expose
            API keys or OAuth secrets.
          </p>
        </div>
      </section>

    </div>
  );
}

export default Integrations;
