import NextImage, { type ImageProps as NextImageProps } from "next/image";
import type { ComponentPropsWithoutRef } from "react";
import { classNames } from "../../utils/classNames";
import { image, imageContainer } from "./Image.css";

export type ImageProps = object;

const Image: React.FC<
	ImageProps & NextImageProps & ComponentPropsWithoutRef<"img">
> = ({ height = 0, width = 0, className, ...props }) => {
	const imageClassName = classNames(image, className ?? "");

	if (height && width) {
		return (
			<NextImage
				className={imageClassName}
				height={height}
				width={width}
				{...props}
			/>
		);
	}

	return (
		<div className={imageContainer} style={{ height, width }}>
			<NextImage
				className={imageClassName}
				fill
				sizes={`${width}`}
				{...props}
			/>
		</div>
	);
};

export default Image;
