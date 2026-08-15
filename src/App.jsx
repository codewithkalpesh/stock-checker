import { useEffect, useState } from "react";
import {
  Plus,
  Package,
  Trash2,
  Cloud,
  CloudOff,
  LoaderCircle,
} from "lucide-react";

import Distributor from "./pages/Distributor";

import {
  getDistributors,
  saveDistributors,
  getCloudDistributors,
  migrateLocalStorageToSupabase,
  saveDistributorsToCloud,
} from "./utils/storage";

import { supabase } from "./lib/supabase";

import "./App.css";

function App() {
  const [distributors, setDistributors] = useState([]);

  const [showForm, setShowForm] = useState(false);

  const [distributorName, setDistributorName] =
    useState("");

  const [selectedDistributorId, setSelectedDistributorId] =
    useState(null);

  const [loading, setLoading] = useState(true);

  const [syncing, setSyncing] = useState(false);

  const [cloudConnected, setCloudConnected] =
    useState(false);

  const [appReady, setAppReady] = useState(false);

  /*
  ========================================================
  INITIAL LOAD
  ========================================================
  */

  useEffect(() => {
    initializeApp();
  }, []);

  const initializeApp = async () => {
    try {
      setLoading(true);

      /*
      ----------------------------------------------------
      STEP 1
      Migrate old localStorage data if necessary
      ----------------------------------------------------
      */

      await migrateLocalStorageToSupabase();

      /*
      ----------------------------------------------------
      STEP 2
      Load data from Supabase
      ----------------------------------------------------
      */

      const cloudData =
        await getCloudDistributors();

      if (cloudData !== null) {
        setDistributors(cloudData);

        /*
        Keep localStorage as a backup.
        */

        saveDistributors(cloudData);

        setCloudConnected(true);
      } else {
        /*
        If cloud fails, use local data.
        */

        const localData =
          getDistributors();

        setDistributors(localData);

        setCloudConnected(false);
      }
    } catch (error) {
      console.error(
        "Failed to initialize app:",
        error
      );

      /*
      Fallback to localStorage.
      */

      const localData =
        getDistributors();

      setDistributors(localData);

      setCloudConnected(false);
    } finally {
      setLoading(false);

      /*
      App is now safe to start syncing.
      */

      setAppReady(true);
    }
  };

  /*
  ========================================================
  REAL-TIME SUPABASE SYNC
  ========================================================
  */

  useEffect(() => {
    if (!appReady) {
      return;
    }

    const channel = supabase
      .channel("stock-checker-realtime")

      /*
      Listen for distributor changes.
      */

      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "distributors",
        },
        async () => {
          console.log(
            "Distributor change detected. Refreshing..."
          );

          await refreshFromCloud();
        }
      )

      /*
      Listen for product changes.
      */

      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "products",
        },
        async () => {
          console.log(
            "Product change detected. Refreshing..."
          );

          await refreshFromCloud();
        }
      )

      .subscribe((status) => {
        console.log(
          "Realtime status:",
          status
        );
      });

    /*
    Cleanup when app closes.
    */

    return () => {
      supabase.removeChannel(channel);
    };
  }, [appReady]);

  /*
  ========================================================
  REFRESH DATA FROM CLOUD
  ========================================================
  */

  const refreshFromCloud = async () => {
    try {
      const cloudData =
        await getCloudDistributors();

      if (cloudData !== null) {
        setDistributors(cloudData);

        saveDistributors(cloudData);

        setCloudConnected(true);
      }
    } catch (error) {
      console.error(
        "Failed to refresh cloud data:",
        error
      );
    }
  };

  /*
  ========================================================
  SAVE LOCAL + CLOUD
  ========================================================
  */

  useEffect(() => {
    if (!appReady) {
      return;
    }

    /*
    Always keep local backup.
    */

    saveDistributors(distributors);

    /*
    Save to Supabase.
    */

    syncToCloud();
  }, [distributors, appReady]);

  /*
  ========================================================
  CLOUD SAVE
  ========================================================
  */

  const syncToCloud = async () => {
    try {
      setSyncing(true);

      const result =
        await saveDistributorsToCloud(
          distributors
        );

      if (result?.success) {
        setCloudConnected(true);
      } else {
        setCloudConnected(false);
      }
    } catch (error) {
      console.error(
        "Cloud sync failed:",
        error
      );

      setCloudConnected(false);
    } finally {
      setSyncing(false);
    }
  };

  /*
  ========================================================
  SELECTED DISTRIBUTOR
  ========================================================
  */

  const selectedDistributor =
    distributors.find(
      (distributor) =>
        distributor.id ===
        selectedDistributorId
    );

  /*
  ========================================================
  ADD DISTRIBUTOR
  ========================================================
  */

  const addDistributor = () => {
    const name =
      distributorName.trim();

    if (!name) {
      return;
    }

    /*
    Prevent duplicate distributor names.
    */

    const alreadyExists =
      distributors.some(
        (distributor) =>
          distributor.name
            .trim()
            .toLowerCase() ===
          name.toLowerCase()
      );

    if (alreadyExists) {
      alert(
        "This distributor already exists."
      );

      return;
    }

    const newDistributor = {
      id: Date.now(),

      name,

      products: [],
    };

    setDistributors(
      (currentDistributors) => [
        ...currentDistributors,
        newDistributor,
      ]
    );

    setDistributorName("");

    setShowForm(false);
  };

  /*
  ========================================================
  DELETE DISTRIBUTOR
  ========================================================
  */

  const deleteDistributor = (id) => {
    const confirmed =
      window.confirm(
        "Are you sure you want to delete this distributor and all its products?"
      );

    if (!confirmed) {
      return;
    }

    setDistributors(
      (currentDistributors) =>
        currentDistributors.filter(
          (distributor) =>
            distributor.id !== id
        )
    );
  };

  /*
  ========================================================
  UPDATE DISTRIBUTOR
  ========================================================
  */

  const updateDistributor =
    (updatedDistributor) => {
      setDistributors(
        (currentDistributors) =>
          currentDistributors.map(
            (distributor) =>
              distributor.id ===
              updatedDistributor.id
                ? updatedDistributor
                : distributor
          )
      );
    };

  /*
  ========================================================
  LOADING SCREEN
  ========================================================
  */

  if (loading) {
    return (
      <div className="app">
        <div className="loading-screen">
          <LoaderCircle
            size={36}
            className="loading-icon"
          />

          <h2>
            Loading StockCheck...
          </h2>

          <p>
            Connecting to cloud
          </p>
        </div>
      </div>
    );
  }

  /*
  ========================================================
  DISTRIBUTOR PAGE
  ========================================================
  */

  if (selectedDistributor) {
    return (
      <Distributor
        distributor={
          selectedDistributor
        }
        onBack={() =>
          setSelectedDistributorId(
            null
          )
        }
        onUpdateDistributor={
          updateDistributor
        }
      />
    );
  }

  /*
  ========================================================
  MAIN PAGE
  ========================================================
  */

  return (
    <div className="app">

      {/* ==================================================
          HEADER
      ================================================== */}

      <header className="header">

        <div>

          <h1>
            StockCheck
          </h1>

          <p>
            Distributor-wise stock checking
          </p>

          {/* CLOUD STATUS */}

          <div
            className={
              cloudConnected
                ? "cloud-status connected"
                : "cloud-status disconnected"
            }
          >

            {cloudConnected ? (
              <>
                <Cloud size={16} />

                <span>
                  {syncing
                    ? "Syncing..."
                    : "Synced to cloud"}
                </span>
              </>
            ) : (
              <>
                <CloudOff size={16} />

                <span>
                  Offline mode
                </span>
              </>
            )}

          </div>

        </div>

        <button
          className="primary-button"
          onClick={() =>
            setShowForm(true)
          }
        >
          <Plus size={20} />

          Add Distributor
        </button>

      </header>


      {/* ==================================================
          MAIN
      ================================================== */}

      <main className="container">

        <div className="section-header">

          <div>

            <h2>
              Your Distributors
            </h2>

            <p>
              {distributors.length}{" "}
              distributor
              {distributors.length !== 1
                ? "s"
                : ""}
            </p>

          </div>

        </div>


        {/* ==================================================
            EMPTY STATE
        ================================================== */}

        {distributors.length === 0 && (
          <div className="empty-state">

            <Package size={48} />

            <h3>
              No distributors yet
            </h3>

            <p>
              Add your first distributor
              to start managing your
              stock list.
            </p>

            <button
              className="primary-button"
              onClick={() =>
                setShowForm(true)
              }
            >
              <Plus size={20} />

              Add Distributor
            </button>

          </div>
        )}


        {/* ==================================================
            DISTRIBUTOR CARDS
        ================================================== */}

        {distributors.length > 0 && (

          <div className="distributor-grid">

            {distributors
              .slice()
              .sort((a, b) =>
                a.name.localeCompare(
                  b.name,
                  undefined,
                  {
                    sensitivity:
                      "base",
                  }
                )
              )
              .map(
                (distributor) => {

                  const totalProducts =
                    distributor
                      .products
                      ?.length || 0;

                  /*
                  Quantity > 0 means
                  stock needs to be ordered.
                  */

                  const requiredProducts =
                    distributor.products?.filter(
                      (product) =>
                        Number(
                          product.quantity
                        ) > 0
                    ).length || 0;

                  return (

                    <div
                      className="distributor-card"
                      key={
                        distributor.id
                      }
                    >

                      <div className="card-icon">

                        <Package
                          size={24}
                        />

                      </div>


                      <div className="card-content">

                        <h3>
                          {
                            distributor.name
                          }
                        </h3>

                        <p>
                          {
                            totalProducts
                          }{" "}
                          product
                          {totalProducts !==
                          1
                            ? "s"
                            : ""}
                        </p>

                        {totalProducts >
                          0 && (

                          <span className="required-small">

                            {
                              requiredProducts
                            }{" "}
                            required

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
                            deleteDistributor(
                              distributor.id
                            )
                          }
                          title="Delete distributor"
                        >
                          <Trash2
                            size={18}
                          />
                        </button>

                      </div>

                    </div>

                  );
                }
              )}

          </div>

        )}

      </main>


      {/* ==================================================
          ADD DISTRIBUTOR MODAL
      ================================================== */}

      {showForm && (

        <div className="modal-overlay">

          <div className="modal">

            <div className="modal-header">

              <div>

                <h2>
                  Add Distributor
                </h2>

                <p>
                  Enter the distributor
                  name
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

              <label>
                Distributor Name
              </label>

              <input
                type="text"
                placeholder="e.g. ABC Pharma"
                value={
                  distributorName
                }
                onChange={(event) =>
                  setDistributorName(
                    event.target.value
                  )
                }
                onKeyDown={(event) => {

                  if (
                    event.key ===
                    "Enter"
                  ) {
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
                onClick={
                  addDistributor
                }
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