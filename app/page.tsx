import HomePageClient from "@/components/home/HomePageClient";
import HomeProviders from "@/components/home/HomeProviders";

export default function Home() {
  return (
    <HomeProviders>
      <HomePageClient />
    </HomeProviders>
  );
}
