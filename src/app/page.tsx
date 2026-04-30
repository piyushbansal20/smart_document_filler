import UploadZone from "@/components/upload-zone";
import TemplateSidebar from "@/components/template-sidebar";

export default function HomePage() {
  return (
    <main className="min-h-screen bg-gray-50">
      <div className="mx-auto max-w-4xl px-4 py-12">
        {/* Header */}
        <div className="mb-10 text-center">
          <h1 className="text-4xl font-bold tracking-tight text-gray-900">
            Smart Document Filler
          </h1>
          <p className="mt-3 text-lg text-gray-600">
            Upload a PDF or DOCX template — AI detects the fields, you fill
            them in, and we generate a completed document.
          </p>
        </div>

        {/* Upload zone */}
        <section className="mb-12">
          <UploadZone />
        </section>

        {/* Saved templates */}
        <section>
          <h2 className="mb-4 text-lg font-semibold text-gray-800">
            Saved Templates
          </h2>
          <TemplateSidebar />
        </section>
      </div>
    </main>
  );
}
