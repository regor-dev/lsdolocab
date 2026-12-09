import { ImgHTMLAttributes } from 'react';

export default function AppLogoIcon({
    className = 'size-8',
    alt = 'LS Dolocab',
    ...props
}: ImgHTMLAttributes<HTMLImageElement>) {
    return (
        <span
            className={`inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full bg-white ${className}`}
        >
            <img
                src="/images/logo.webp"
                alt={alt}
                className="h-full w-full scale-[1.18] rounded-full object-cover"
                {...props}
            />
        </span>
    );
}