import imageCompression from "browser-image-compression";

export const compressImage = async(file) => {

    const options = {
        maxSizeMB : 1, // Maximum file size
        maxWidthOrHight : 1920, // Resize large images
        useWebWorker : true, // Better performance
        initialQuality : 0.8 // 80% quality
    }

    try {
        const compressedFile = await imageCompression(file , options);


    return compressedFile;
    } catch (error) {
        return file;
    }
}