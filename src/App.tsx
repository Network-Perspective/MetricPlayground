import { useState } from "react";
import { SingleUserPlayground } from "./components/SingleUserPlayground";
import { GroupView } from "./components/GroupView";

type Tab = "single" | "group";

function App() {
  const [activeTab, setActiveTab] = useState<Tab>("single");

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white border-b border-gray-200 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <h1 className="text-3xl font-bold text-gray-900">
            Email Batching Playground
          </h1>
          <p className="text-gray-600 mt-2">
            Interactive prototype to test the CV-of-gaps email batching metric
          </p>
        </div>
      </header>

      {/* Tab Navigation - hidden for now, keeping Single User as default */}
      <div className="hidden bg-white border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <nav className="flex space-x-8" aria-label="Tabs">
            <button
              onClick={() => setActiveTab("single")}
              className={`
                py-4 px-1 border-b-2 font-medium text-sm transition-colors
                ${
                  activeTab === "single"
                    ? "border-blue-500 text-blue-600"
                    : "border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300"
                }
              `}
            >
              Single User
            </button>
            <button
              onClick={() => setActiveTab("group")}
              className={`
                py-4 px-1 border-b-2 font-medium text-sm transition-colors
                ${
                  activeTab === "group"
                    ? "border-blue-500 text-blue-600"
                    : "border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300"
                }
              `}
            >
              Group View
            </button>
          </nav>
        </div>
      </div>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {activeTab === "single" ? <SingleUserPlayground /> : <GroupView />}
      </main>

      {/* Footer */}
      <footer className="bg-white border-t border-gray-200 mt-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="space-y-4">
            <div>
              <h3 className="text-sm font-semibold text-gray-900 mb-2">
                About the Metric
              </h3>
              <p className="text-sm text-gray-600">
                The <strong>CV of Time Gaps</strong> metric measures email batching behavior by
                calculating the Coefficient of Variation (CV = Standard Deviation / Mean) of the
                time gaps between consecutive emails.
              </p>
            </div>

            <div>
              <h3 className="text-sm font-semibold text-gray-900 mb-2">
                Interpretation
              </h3>
              <ul className="text-sm text-gray-600 space-y-1">
                <li>
                  <strong>High CV (1.5+):</strong> Large variation in gaps = good batching
                  (tight clusters with long breaks)
                </li>
                <li>
                  <strong>Low CV (below 0.8):</strong> Uniform gaps = poor batching
                  (constant email checking)
                </li>
              </ul>
            </div>

            <div className="pt-4 border-t border-gray-200">
              <p className="text-xs text-gray-500">
                This is a prototype for testing email batching metrics. The scenarios include
                examples that demonstrate both strengths and weaknesses of the CV-of-gaps approach.
              </p>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}

export default App;
