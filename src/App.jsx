import { useEffect, useState } from "react";
import { Plus, Package, Trash2 } from "lucide-react";
import Distributor from "./pages/Distributor";
import {
  getDistributors,
  saveDistributors,
} from "./utils/storage";
import "./App.css";

function App() {
  const [distributors, setDistributors] = useState(
    getDistributors
  );

  const [showForm, setShowForm] = useState(false);
  const [distributorName, setDistributorName] = useState("");
  const [selectedDistributorId, setSelectedDistributorId] =
    useState(null);

  // Save data automatically whenever distributors change
  useEffect(() => {
    saveDistributors(distributors);
  }, [distributors]);

  const selectedDistributor = distributors.find(
    (distributor) =>
      distributor.id === selectedDistributorId
  );

  const addDistributor = () => {
    const name = distributorName.trim();

    if (!name) {
      return;
    }

    const newDistributor = {
      id: Date.now(),
      name,
      products: [],
    };

    setDistributors((currentDistributors) => [
      ...currentDistributors,
      newDistributor,
    ]);

    setDistributorName("");
    setShowForm(false);
  };

  const deleteDistributor = (id) => {
    const confirmed = window.confirm(
      "Are you sure you want to delete this distributor and all its products?"
    );

    if (!confirmed) {
      return;
    }

    setDistributors((currentDistributors) =>
      currentDistributors.filter(
        (distributor) => distributor.id !== id
      )
    );
  };

  const updateDistributor = (updatedDistributor) => {
    setDistributors((currentDistributors) =>
      currentDistributors.map((distributor) =>
        distributor.id === updatedDistributor.id
          ? updatedDistributor
          : distributor
      )
    );
  };

  // Open distributor page
  if (selectedDistributor) {
    return (
      <Distributor
        distributor={selectedDistributor}
        onBack={() => setSelectedDistributorId(null)}
        onUpdateDistributor={updateDistributor}
      />
    );
  }

  return (
    <div className="app">
      {/* Header */}
      <header className="header">
        <div>
          <h1>StockCheck</h1>
          <p>Distributor-wise stock checking</p>
        </div>

        <button
          className="primary-button"
          onClick={() => setShowForm(true)}
        >
          <Plus size={20} />
          Add Distributor
        </button>
      </header>

      {/* Main */}
      <main className="container">
        <div className="section-header">
          <div>
            <h2>Your Distributors</h2>

            <p>
              {distributors.length} distributor
              {distributors.length !== 1 ? "s" : ""}
            </p>
          </div>
        </div>

        {/* Empty State */}
        {distributors.length === 0 && (
          <div className="empty-state">
            <Package size={48} />

            <h3>No distributors yet</h3>

            <p>
              Add your first distributor to start managing
              your stock list.
            </p>

            <button
              className="primary-button"
              onClick={() => setShowForm(true)}
            >
              <Plus size={20} />
              Add Distributor
            </button>
          </div>
        )}

        {/* Distributor Cards */}
        {distributors.length > 0 && (
          <div className="distributor-grid">
            {distributors.map((distributor) => {
              const totalProducts =
                distributor.products?.length || 0;

              const requiredProducts =
                distributor.products?.filter(
                  (product) => !product.checked
                ).length || 0;

              return (
                <div
                  className="distributor-card"
                  key={distributor.id}
                >
                  <div className="card-icon">
                    <Package size={24} />
                  </div>

                  <div className="card-content">
                    <h3>{distributor.name}</h3>

                    <p>
                      {totalProducts} product
                      {totalProducts !== 1 ? "s" : ""}
                    </p>

                    {totalProducts > 0 && (
                      <span className="required-small">
                        {requiredProducts} required
                      </span>
                    )}
                  </div>

                  <div className="card-actions">
                    <button
                      className="open-button"
                      onClick={() =>
                        setSelectedDistributorId(
                          distributor.id
                        )
                      }
                    >
                      Open →
                    </button>

                    <button
                      className="delete-button"
                      onClick={() =>
                        deleteDistributor(distributor.id)
                      }
                      title="Delete distributor"
                    >
                      <Trash2 size={18} />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </main>

      {/* Add Distributor Modal */}
      {showForm && (
        <div className="modal-overlay">
          <div className="modal">
            <div className="modal-header">
              <div>
                <h2>Add Distributor</h2>

                <p>
                  Enter the distributor name
                </p>
              </div>

              <button
                className="close-button"
                onClick={() => {
                  setShowForm(false);
                  setDistributorName("");
                }}
              >
                ×
              </button>
            </div>

            <div className="form-group">
              <label>Distributor Name</label>

              <input
                type="text"
                placeholder="e.g. ABC Pharma"
                value={distributorName}
                onChange={(event) =>
                  setDistributorName(event.target.value)
                }
                onKeyDown={(event) => {
                  if (event.key === "Enter") {
                    addDistributor();
                  }
                }}
                autoFocus
              />
            </div>

            <div className="modal-actions">
              <button
                className="secondary-button"
                onClick={() => {
                  setShowForm(false);
                  setDistributorName("");
                }}
              >
                Cancel
              </button>

              <button
                className="primary-button"
                onClick={addDistributor}
              >
                <Plus size={18} />
                Add Distributor
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default App;