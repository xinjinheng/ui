import { ChartAreaInteractive } from "@/app/(examples)/dashboard/components/chart-area-interactive"
import { DataTable } from "@/app/(examples)/dashboard/components/data-table"
import { SectionCards } from "@/app/(examples)/dashboard/components/section-cards"
import data from "@/app/(examples)/dashboard/data.json"
import { withErrorBoundary } from "@/lib/error-protection"

// 使用错误边界包裹DataTable组件
const SafeDataTable = withErrorBoundary(DataTable, undefined, 'Dashboard DataTable')

// 使用错误边界包裹ChartAreaInteractive组件
const SafeChartAreaInteractive = withErrorBoundary(ChartAreaInteractive, undefined, 'Dashboard Chart')

// 使用错误边界包裹SectionCards组件
const SafeSectionCards = withErrorBoundary(SectionCards, undefined, 'Dashboard SectionCards')

export default function Page() {
  return (
    <div className="@container/main flex flex-1 flex-col gap-2">
      <div className="flex flex-col gap-4 py-4 md:gap-6 md:py-6">
        <SafeSectionCards />
        <div className="px-4 lg:px-6">
          <SafeChartAreaInteractive />
        </div>
        <SafeDataTable data={data} />
      </div>
    </div>
  )
}
