"use client";
import Image from "next/image";
import Icon from "@/components/Icon";

interface HotelCardProps {
  hotel: any;
  selected?: boolean;
}

export default function HotelCard({ hotel, selected }: HotelCardProps) {
  const price = hotel?.price || hotel?.pricePerNight || 0;
  const fallbackImage = "https://images.unsplash.com/photo-1566073771259-6a8506099945?q=80&w=800";

  return (
    <div className={`bg-paper border rounded-2xl overflow-hidden transition-colors h-full ${selected ? "border-forest ring-2 ring-forest/20" : "border-sand hover:border-moss"}`}>
      <div className="aspect-[16/10] relative overflow-hidden bg-sand">
        <Image
          src={hotel.image && hotel.image.startsWith("http") ? hotel.image : fallbackImage}
          alt={hotel.name}
          fill
          unoptimized
          className="object-cover"
        />
        <span className="absolute top-3 left-3 bg-paper/95 px-2.5 py-1 rounded-full text-xs font-semibold flex items-center gap-1">
          <Icon name="star" className="w-3.5 h-3.5 text-ochre" /> {hotel.rating || "4.5"}
        </span>
        <span className="absolute top-3 right-3 bg-forest text-paper px-2.5 py-1 rounded-full text-xs">
          {hotel.type === "hostel" ? "Хостел" : "Апартаменты"}
        </span>
        {selected && (
          <span className="absolute bottom-3 right-3 bg-forest text-paper w-8 h-8 rounded-full flex items-center justify-center">
            <Icon name="check" className="w-4 h-4" strokeWidth={2.5} />
          </span>
        )}
      </div>
      <div className="p-5">
        <h3 className="font-semibold text-lg leading-snug line-clamp-1">{hotel.name}</h3>
        <p className="text-muted text-sm mt-1 flex items-center gap-1.5">
          <Icon name="pin" className="w-4 h-4 shrink-0" />
          <span className="line-clamp-1">{hotel.address}</span>
        </p>
        <div className="mt-4 pt-4 border-t border-sand flex items-baseline justify-between">
          <span className="text-xs text-muted">{hotel.type === "hostel" ? "за место в сутки" : "за квартиру в сутки (до 4 чел.)"}</span>
          <span className="text-xl font-semibold">{Number(price).toLocaleString("ru-RU")} ₸</span>
        </div>
      </div>
    </div>
  );
}
