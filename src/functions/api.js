import axios from "axios";
import toast from "react-hot-toast";
import { typeToCategoryMap } from "./constants";

// Set VITE_API_BASE_URL in frontend/.env.local to point at a local backend
// (e.g. http://localhost:3001/api/sku). Falls back to the deployed API.
const BASE_URI =
  import.meta.env.VITE_API_BASE_URL ||
  "https://product-db-c5u9.onrender.com/api/sku";

// Toasts must be given text: rendering an Error object blanks the whole page.
export const errorMessage = (error) =>
  error.response?.data?.message || error.message;

export const fetchMaterials = async () => {
  const res = await axios.get(`${BASE_URI}/materials`);
  // A record saved without a name would crash every list that sorts by it.
  return res.data.data.filter((m) => m.name);
};

export const fetchTypes = async () => {
  const res = await axios.get(`${BASE_URI}/types`);
  return res.data.data;
};

export const fetchProductsByType = async (type) => {
  try {
    const res = await axios.get(`${BASE_URI}/products/${type}`);
    return res.data.products 
      ? res.data 
      : { products: Array.isArray(res.data) ? res.data : [] };
  } catch (error) {
    toast.error("Error fetching products");
    return { products: [] };
  }
};

export const fetchColors = async () => {
  const response = await axios.get(`${BASE_URI}/colors`);
  const { outerColors, innerColors, rimColors } = response.data.data;
  return { outerColors, innerColors, rimColors };
};

export const addMaterial = async (material, code) => {
  const res = await axios.post(`${BASE_URI}/add-material`, {
    name: material,
    code,
  });
  return res.data;
};

export const getColorCode = async (outerColor, innerColor, rimColor) => {
  try {
    const res = await axios.post(`${BASE_URI}/get-color-code`, {
      outerColor,
      innerColor,
      rimColor,
    });
    console.log("Color code response:", res.data.data);

    if (res.data.message) {
      toast.error(res.data.message);
    }
    return res.data.data;
  } catch (error) {
    toast.error(errorMessage(error));
    toast.error("Something went wrong");
  }
};

// Silent variant of getColorCode for live "does this combo exist yet" checks —
// a combo not existing is an expected, common state here, not an error to toast.
export const checkColorCombo = async (outerColor, innerColor, rimColor) => {
  try {
    const res = await axios.post(`${BASE_URI}/get-color-code`, {
      outerColor,
      innerColor,
      rimColor,
    });
    return { exists: !!res.data.exists, code: res.data.data ?? null };
  } catch {
    return { exists: false, code: null };
  }
};

export const getDesignCode = async (productName) => {
  try {
    if (!productName) {
      toast.error("Product name is required");
      return null;
    }
    const res = await axios.post(`${BASE_URI}/design-code`, {
      productName,
    });

    if (!res.data.success) { 
      toast.error(res.data.message || "Failed to get design code");
      return null;
    }
    return res.data.designCode;

  } catch (error) {
    toast.error("Design code error:", error);
    toast.error("Something went wrong while fetching design code");    
    return null;
  }
}

export const addProduct = async (name, category) => {
  const res = await axios.post(`${BASE_URI}/add-product`, {
    name,
    category,
  });
  return res.data;
};

export const fetchAllColorEntries = async () => {
  try {
    const res = await axios.get(`${BASE_URI}/color-entries`);
    return res.data;
  } catch (error) {
    toast.error(errorMessage(error));
  }
}

export const fetchAllCodes = async () => {
  try {
    const res = await axios.get(`${BASE_URI}/all-codes`);
    return res.data.data;
  } catch (error) {
    toast.error(errorMessage(error));
  }
}

export const getMaterialSku = async (material, color, typology, product) => {
  try {
    const res = await axios.post(`${BASE_URI}/get-msku`, {
      materialName: material,
      colour: color,
      typology,
      category: typeToCategoryMap[typology],
      productName: product
    });

    // Validate response structure
    if (!res.data) {
      throw new Error('No data received from server');
    }

    // Handle both possible success responses
    const skuData = res.data.data || res.data;
    if (!skuData.skuCode && !skuData.newSKU?.skuCode) {
      throw new Error('Invalid SKU data structure');
    }

    // Return consistent structure
    return {
      success: true,
      skuCode: skuData.skuCode || skuData.newSKU.skuCode,
      data: skuData
    };

  } catch (error) {
    toast.error('getMaterialSku error:', error);
    // Return error information instead of string
    return {
      success: false,
      error: error.response?.data?.message || error.message,
      status: error.response?.status
    };
  }
};

export const generateSKU = async (
  material,
  outerColor,
  innerColor,
  rimColor,
  typology,
  productName
) => {
  try {
    const res = await axios.post(`${BASE_URI}/get-sku`, {
      materialName: material,
      outerColor,
      innerColor,
      rimColor,
      typology,
      category: typeToCategoryMap[typology],
      productName
    });

    // Validate response
    if (!res.data) {
      throw new Error('No data received from server');
    }

    // Handle both possible success responses
    const skuCode = res.data.skuCode || res.data.newSKU?.skuCode;
    if (!skuCode) {
      throw new Error('No SKU code in response');
    }

    return {
      success: true,
      skuCode,
      data: res.data
    };

  } catch (error) {
    toast.error('generateSKU error:', error);
    return {
      success: false,
      error: error.response?.data?.message || error.message,
      status: error.response?.status
    };
  }
};
export const createShopifyProduct = async (skuCode) => {
  try {
    const res = await axios.post(`${BASE_URI}/shopify/create-product`, {
      skuCode,
    });
    return { success: true, ...res.data };
  } catch (error) {
    return {
      success: false,
      error: error.response?.data?.message || error.message,
    };
  }
};

export const syncShopifyStatus = async () => {
  try {
    const res = await axios.post(`${BASE_URI}/shopify/sync-status`);
    return { success: true, ...res.data };
  } catch (error) {
    return {
      success: false,
      error: error.response?.data?.message || error.message,
    };
  }
};
