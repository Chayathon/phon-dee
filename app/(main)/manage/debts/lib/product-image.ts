import "server-only";
import { deleteFile, getFile, uploadFile } from "@/lib/file";

const PRODUCT_IMAGE_PREFIX = "products/";

export function getProductImage(name: string) {
    return getFile(`${PRODUCT_IMAGE_PREFIX}${name}`);
}

export const uploadProductImage = (file: File) =>
    uploadFile(file, {
        prefix: PRODUCT_IMAGE_PREFIX,
        extensions: {
            "image/jpeg": "jpg",
            "image/png": "png",
            "image/webp": "webp",
        },
        maxBytes: 4 * 1024 * 1024,
        invalidTypeMessage: "รูปสินค้าต้องเป็นไฟล์ JPEG, PNG หรือ WebP",
        tooLargeMessage: "รูปสินค้าต้องมีขนาดไม่เกิน 4 MB",
    });

export async function removeProductImage(url: string | null) {
    if (!url) return;
    try {
        await deleteFile(url);
    } catch (e) {
        console.error("Failed to delete product image", url, e);
    }
}
