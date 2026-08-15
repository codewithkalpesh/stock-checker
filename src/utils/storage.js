const STORAGE_KEY = "stock-checker-distributors";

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