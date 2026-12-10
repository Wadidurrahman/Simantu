import AuthenticatedLayout from '@/Components/Layout/AuthenticatedLayout';
import { Head } from '@inertiajs/react';
import DashboardHeader from '@/Components/Dashboard/DashboardHeader';
import KpiCards from '@/Components/Dashboard/KpiCards';
import RecentActivityTable from '@/Components/Dashboard/RecentActivityTable';
import BudgetAbsorption from '@/Components/Dashboard/BudgetAbsorption';
import VisitorChart from '@/Components/Dashboard/VisitorChart';

export default function Dashboard({
    kpi = {},
    kegiatanTerkini = [],
    serapanAnggaran = [],
    grafikKunjungan = null,
    tahun,
}) {
    return (
        <AuthenticatedLayout>
            <Head title="Dashboard" />

            <div className="flex w-full max-w-full flex-col gap-3.5 pb-4 xl:h-[calc(100vh-5.75rem)] xl:min-h-[540px] xl:overflow-hidden xl:pb-0">
                <div className="shrink-0">
                    <DashboardHeader tahun={tahun} />
                </div>

                <div className="shrink-0">
                    <KpiCards kpi={kpi} />
                </div>

                <div className="grid min-h-0 flex-1 grid-cols-1 items-stretch gap-4 xl:grid-cols-3">
                    <div className="flex min-h-[320px] min-w-0 flex-col xl:col-span-2 xl:min-h-0">
                        <RecentActivityTable kegiatan={kegiatanTerkini} />
                    </div>
                    <div className="flex min-h-0 min-w-0 flex-col gap-3.5 xl:overflow-y-auto">
                        <VisitorChart data={grafikKunjungan} />
                        <BudgetAbsorption anggaran={serapanAnggaran} />
                    </div>
                </div>
            </div>
        </AuthenticatedLayout>
    );
}
