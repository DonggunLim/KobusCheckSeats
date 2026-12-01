"use client";

import { JobHistoryList, JobHistoryProvider } from "@/entities/job-history";
import { Header } from "@/shared/ui";
import { SearchPanel } from "@/widgets";

export default function Home() {
  return (
    <JobHistoryProvider limit={20}>
      <div className="min-h-screen flex flex-col">
        <Header />

        <main
          id="main-content"
          tabIndex={-1}
          className="mx-auto grid w-full max-w-7xl items-start gap-5 px-4 py-5 sm:px-6 sm:py-8 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)] lg:gap-6"
        >
          <SearchPanel />
          <JobHistoryList />
        </main>
      </div>
    </JobHistoryProvider>
  );
}
