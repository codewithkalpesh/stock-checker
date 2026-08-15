import { supabase } from "../lib/supabase";

const STORAGE_KEY = "stock-checker-distributors";
const MIGRATION_KEY = "stock-checker-supabase-migrated";

/*
========================================================
LOCAL STORAGE
========================================================
*/

export const getDistributors = () => {
  try {
    const data = localStorage.getItem(STORAGE_KEY);

    if (!data) {
      return [];
    }

    return JSON.parse(data);
  } catch (error) {
    console.error(
      "Failed to load distributors:",
      error
    );

    return [];
  }
};

export const saveDistributors = (distributors) => {
  try {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify(distributors)
    );
  } catch (error) {
    console.error(
      "Failed to save distributors:",
      error
    );
  }
};

export const clearDistributors = () => {
  localStorage.removeItem(STORAGE_KEY);
};


/*
========================================================
GET DATA FROM SUPABASE
========================================================
*/

export const getCloudDistributors = async () => {
  try {
    const { data, error } = await supabase
      .from("distributors")
      .select(`
        id,
        local_id,
        name,
        created_at,
        products (
          id,
          local_id,
          name,
          quantity,
          created_at,
          updated_at
        )
      `)
      .order("name", {
        ascending: true,
      });

    if (error) {
      console.error(
        "Failed to load data from Supabase:",
        error
      );

      return null;
    }

    const distributors = (data || []).map(
      (distributor) => ({
        /*
          Keep your existing local ID structure.
        */
        id:
          distributor.local_id ||
          distributor.id,

        name: distributor.name,

        products: (distributor.products || [])
          .map((product) => ({
            id:
              product.local_id ||
              product.id,

            name: product.name,

            quantity:
              Number(product.quantity) || 0,
          }))
          .sort((a, b) =>
            a.name.localeCompare(
              b.name,
              undefined,
              {
                sensitivity: "base",
              }
            )
          ),
      })
    );

    return distributors;
  } catch (error) {
    console.error(
      "Supabase connection failed:",
      error
    );

    return null;
  }
};


/*
========================================================
ONE-TIME LOCAL STORAGE MIGRATION
========================================================
*/

export const migrateLocalStorageToSupabase =
  async () => {
    try {
      /*
        If migration was already completed,
        don't run it again.
      */

      const migrationCompleted =
        localStorage.getItem(
          MIGRATION_KEY
        );

      if (migrationCompleted === "true") {
        return {
          success: true,
          migrated: false,
          message:
            "Migration already completed.",
        };
      }

      const localDistributors =
        getDistributors();

      /*
        Nothing to migrate.
      */

      if (
        !localDistributors ||
        localDistributors.length === 0
      ) {
        localStorage.setItem(
          MIGRATION_KEY,
          "true"
        );

        return {
          success: true,
          migrated: false,
          message:
            "No local data found.",
        };
      }

      /*
        Check if cloud already contains data.
      */

      const {
        data: cloudDistributors,
        error: cloudError,
      } = await supabase
        .from("distributors")
        .select("id")
        .limit(1);

      if (cloudError) {
        console.error(
          "Could not check Supabase:",
          cloudError
        );

        return {
          success: false,
          migrated: false,
          message:
            "Could not connect to Supabase.",
        };
      }

      /*
        Cloud already has data.
        Don't migrate again.
      */

      if (
        cloudDistributors &&
        cloudDistributors.length > 0
      ) {
        localStorage.setItem(
          MIGRATION_KEY,
          "true"
        );

        return {
          success: true,
          migrated: false,
          message:
            "Cloud data already exists.",
        };
      }

      /*
        Cloud is empty.
        Transfer localStorage data.
      */

      for (
        const distributor of localDistributors
      ) {
        const distributorLocalId =
          String(distributor.id);

        /*
          Insert distributor.
        */

        const {
          data: insertedDistributor,
          error: distributorError,
        } = await supabase
          .from("distributors")
          .insert({
            local_id:
              distributorLocalId,

            name:
              distributor.name,
          })
          .select("id")
          .single();

        if (distributorError) {
          console.error(
            "Failed to migrate distributor:",
            distributor.name,
            distributorError
          );

          continue;
        }

        /*
          Products.
        */

        const products =
          distributor.products || [];

        if (products.length === 0) {
          continue;
        }

        const productsToInsert =
          products.map((product) => ({
            distributor_id:
              insertedDistributor.id,

            local_id:
              String(product.id),

            name:
              product.name,

            quantity:
              Number(product.quantity) || 0,
          }));

        const {
          error: productsError,
        } = await supabase
          .from("products")
          .insert(
            productsToInsert
          );

        if (productsError) {
          console.error(
            "Failed to migrate products for:",
            distributor.name,
            productsError
          );
        }
      }

      localStorage.setItem(
        MIGRATION_KEY,
        "true"
      );

      return {
        success: true,
        migrated: true,
        message:
          "Existing local data migrated successfully.",
      };
    } catch (error) {
      console.error(
        "Migration failed:",
        error
      );

      return {
        success: false,
        migrated: false,
        message:
          "Migration failed.",
      };
    }
  };


/*
========================================================
SAVE COMPLETE DATA TO SUPABASE
========================================================
*/

export const saveDistributorsToCloud =
  async (distributors) => {
    try {
      /*
      ----------------------------------------------------
      SAVE DISTRIBUTORS
      ----------------------------------------------------
      */

      for (
        const distributor of distributors
      ) {
        const distributorLocalId =
          String(distributor.id);

        /*
          UPSERT distributor.

          The database has:
          UNIQUE(local_id)
        */

        const {
          data: cloudDistributor,
          error: distributorError,
        } = await supabase
          .from("distributors")
          .upsert(
            {
              local_id:
                distributorLocalId,

              name:
                distributor.name,
            },
            {
              onConflict:
                "local_id",
            }
          )
          .select("id")
          .single();

        if (distributorError) {
          console.error(
            "Failed to save distributor:",
            distributorError
          );

          continue;
        }

        const cloudDistributorId =
          cloudDistributor.id;

        /*
        --------------------------------------------------
        SAVE PRODUCTS
        --------------------------------------------------
        */

        const products =
          distributor.products || [];

        if (products.length > 0) {
          const productsToSave =
            products.map(
              (product) => ({
                distributor_id:
                  cloudDistributorId,

                local_id:
                  String(product.id),

                name:
                  product.name,

                quantity:
                  Number(
                    product.quantity
                  ) || 0,

                updated_at:
                  new Date().toISOString(),
              })
            );

          /*
            UPSERT products.

            Database has:
            UNIQUE(distributor_id, local_id)
          */

          const {
            error: productsError,
          } = await supabase
            .from("products")
            .upsert(
              productsToSave,
              {
                onConflict:
                  "distributor_id,local_id",
              }
            );

          if (productsError) {
            console.error(
              "Failed to save products:",
              productsError
            );
          }
        }

        /*
        --------------------------------------------------
        DELETE PRODUCTS REMOVED FROM THIS DISTRIBUTOR
        --------------------------------------------------
        */

        const localProductIds =
          products.map((product) =>
            String(product.id)
          );

        const {
          data: cloudProducts,
          error: productsFetchError,
        } = await supabase
          .from("products")
          .select(
            "id, local_id"
          )
          .eq(
            "distributor_id",
            cloudDistributorId
          );

        if (productsFetchError) {
          console.error(
            "Failed to check old products:",
            productsFetchError
          );
        } else {
          const productsToDelete =
            (cloudProducts || [])
              .filter(
                (cloudProduct) =>
                  !localProductIds.includes(
                    cloudProduct.local_id
                  )
              )
              .map(
                (product) =>
                  product.id
              );

          if (
            productsToDelete.length >
            0
          ) {
            const {
              error: deleteError,
            } = await supabase
              .from("products")
              .delete()
              .in(
                "id",
                productsToDelete
              );

            if (deleteError) {
              console.error(
                "Failed to delete old products:",
                deleteError
              );
            }
          }
        }
      }

      /*
      ----------------------------------------------------
      DELETE DISTRIBUTORS REMOVED FROM LOCAL DATA
      ----------------------------------------------------
      */

      const localDistributorIds =
        distributors.map(
          (distributor) =>
            String(distributor.id)
        );

      const {
        data: cloudDistributors,
        error: cloudFetchError,
      } = await supabase
        .from("distributors")
        .select(
          "id, local_id"
        );

      if (cloudFetchError) {
        console.error(
          "Failed to check cloud distributors:",
          cloudFetchError
        );
      } else {
        const distributorsToDelete =
          (cloudDistributors || [])
            .filter(
              (cloudDistributor) =>
                !localDistributorIds.includes(
                  cloudDistributor.local_id
                )
            )
            .map(
              (distributor) =>
                distributor.id
            );

        if (
          distributorsToDelete.length >
          0
        ) {
          const {
            error: deleteError,
          } = await supabase
            .from("distributors")
            .delete()
            .in(
              "id",
              distributorsToDelete
            );

          if (deleteError) {
            console.error(
              "Failed to delete distributors:",
              deleteError
            );
          }
        }
      }

      /*
      ----------------------------------------------------
      LOCAL BACKUP
      ----------------------------------------------------
      */

      saveDistributors(
        distributors
      );

      return {
        success: true,
      };
    } catch (error) {
      console.error(
        "Failed to save data to Supabase:",
        error
      );

      return {
        success: false,
      };
    }
  };