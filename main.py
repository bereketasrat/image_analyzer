import cv2

# Read the image
image = cv2.imread("sample.jpg")

if image is not None:

    # Obtain the original image dimensions
    height, width = image.shape[:2]

    print("Original Image Dimensions")
    print("Width:", width, "pixels")
    print("Height:", height, "pixels")

    # Reduce the image dimensions by 50%
    smaller_image = cv2.resize(
        image,
        (width // 2, height // 2)
    )

    # Retrieve the new dimensions
    resized_height, resized_width = smaller_image.shape[:2]

    print("\nNew Image Dimensions")
    print("Width:", resized_width, "pixels")
    print("Height:", resized_height, "pixels")

    # Apply Gaussian Blur
    blurred_image = cv2.GaussianBlur(
        smaller_image,
        (5, 5),
        0
    )

    # Save the processed image
    cv2.imwrite("processed_image.jpg", blurred_image)

    print("\nProcessed image saved successfully.")

    # Display the images
    cv2.imshow("Original Version", image)
    cv2.imshow("Reduced Version", smaller_image)
    cv2.imshow("Gaussian Blur Version", blurred_image)

    cv2.waitKey(0)
    cv2.destroyAllWindows()

else:
    print("Image loading failed.")