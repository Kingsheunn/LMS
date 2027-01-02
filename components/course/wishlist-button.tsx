"use client";

import { useState } from "react";
import { Heart } from "lucide-react";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { useRouter } from "next/navigation";

interface WishlistButtonProps {
  courseId: string;
  className?: string;
  initialInWishlist?: boolean;
}

export function WishlistButton({ courseId, className, initialInWishlist = false }: WishlistButtonProps) {
  const router = useRouter();
  const [inWishlist, setInWishlist] = useState(initialInWishlist);
  const [loading, setLoading] = useState(false);

  const toggleWishlist = async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/courses/${courseId}/wishlist`, {
        method: "POST",
      });

      if (res.status === 401) {
        router.push("/sign-in");
        return;
      }

      if (!res.ok) {
        throw new Error("Failed to update wishlist");
      }

      const data = await res.json();
      setInWishlist(data.inWishlist);
      router.refresh();

      toast.success(
        data.inWishlist
          ? "Added to wishlist"
          : "Removed from wishlist"
      );
    } catch {
      toast.error("Something went wrong");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Button
      variant="ghost"
      size="icon"
      className={cn("min-h-11 min-w-11 hover:bg-transparent", className)}
      onClick={toggleWishlist}
      disabled={loading}
      aria-label={inWishlist ? "Remove from wishlist" : "Save to wishlist"}
      aria-pressed={inWishlist}
    >
      <Heart
        className={cn(
          "h-5 w-5 transition-all",
          inWishlist ? "fill-red-500 text-red-500" : "text-muted-foreground"
        )}
      />
    </Button>
  );
}
