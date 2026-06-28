// app/page.tsx
import Pohw from "@/components/Pohw";
import { SolanaProvider } from "@/components/SolanaProvider";

export default function Page() {
  return (
    <SolanaProvider>
      <Pohw />
    </SolanaProvider>
  );
}
