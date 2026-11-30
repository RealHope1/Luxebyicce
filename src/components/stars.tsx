import { Star } from "lucide-react";

export function Stars({ rating, className = "w-3.5 h-3.5" }: { rating: number; className?: string }) {
  return (
    <span className="inline-flex items-center gap-0.5" aria-label={`${rating} out of 5 stars`}>
      {[1, 2, 3, 4, 5].map((i) => (
        <Star
          key={i}
          className={`${className} ${i <= Math.round(rating) ? "fill-amber-400 text-amber-400" : "text-blush-200"}`}
        />
      ))}
    </span>
  );
}
