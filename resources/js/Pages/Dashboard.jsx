import AuthenticatedLayout from '@/Components/Layout/AuthenticatedLayout';
import { Head } from '@inertiajs/react';
import DashboardHeader from '@/Components/Dashboard/DashboardHeader';
import KpiCards from '@/Components/Dashboard/KpiCards';
import RecentActivityTable from '@/Components/Dashboard/RecentActivityTable';
import BudgetAbsorption from '@/Components/Dashboard/BudgetAbsorption';

export default function Dashboard({ kpi = {}, kegiatanTerkini = [], serapanAnggaran = [], tahun }) {
    return (
        <AuthenticatedLayout>
            <Head title="Dashboard" />

            <div className="w-full max-w-full space-y-4 pb-4">
                <DashboardHeader tahun={tahun} />
                <KpiCards kpi={kpi} />

                <div className="grid grid-cols-1 items-stretch gap-4 xl:grid-cols-3">
                    <div className="min-w-0 xl:col-span-2">
                        <RecentActivityTable kegiatan={kegiatanTerkini} />
                    </div>
                    <div className="min-w-0">
                        <BudgetAbsorption anggaran={serapanAnggaran} />
                    </div>
                </div>
            </div>
        </AuthenticatedLayout>
    );
}
