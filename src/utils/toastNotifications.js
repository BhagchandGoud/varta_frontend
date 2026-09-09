import toast from "react-hot-toast";

const defaultOptions = {
  duration: 4000,
};

const getToastId = (message, type) => `${type}:${message}`;

const createToast = (type, message, options = {}) => {
  if (!message) return null;

  const toastId = options.id || getToastId(message, type);
  if (toast.isActive(toastId)) return toastId;

  const toastOptions = {
    id: toastId,
    ...defaultOptions,
    ...options,
  };

  if (type === "success") return toast.success(message, toastOptions);
  if (type === "error") return toast.error(message, toastOptions);
  if (type === "info") return toast(message, {
    ...toastOptions,
    icon: options.icon ?? "ℹ️",
  });

  return toast(message, toastOptions);
};

export const notifySuccess = (message, options) =>
  createToast("success", message, options);

export const notifyError = (message, options) =>
  createToast("error", message, options);

export const notifyInfo = (message, options) =>
  createToast("info", message, options);

export const notify = (message, options) =>
  createToast("default", message, options);
