import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { Home, DollarSign, Target, TrendingUp, Settings, LogOut, Coins } from 'lucide-react'
import { useAuthStore } from '@/store/auth'

export default function Sidebar() {
  const pathname = usePathname()
  const { user } = useAuthStore()

  const navigation = [
    { name: 'Dashboard', href: '/dashboard', icon: Home },
    { name: 'Contribuições', href: '/contributions', icon: DollarSign },
    { name: 'Dividendos', href: '/dividends', icon: Coins },
    { name: 'Metas', href: '/goals', icon: Target },
    { name: 'Simulações', href: '/simulations', icon: TrendingUp },
    { name: 'Configurações', href: '/settings', icon: Settings },
  ]

  const isActive = (path: string) => pathname === path

  return (
    <div className="flex flex-col w-64 bg-white dark:bg-gray-800 border-r border-gray-200 dark:border-gray-700 min-h-screen">
      <div className="flex items-center justify-center h-16 border-b border-gray-200 dark:border-gray-700">
        <h1 className="text-2xl font-bold text-blue-600 dark:text-blue-400">RendeAí</h1>
      </div>

      <div className="flex-1 flex flex-col pt-5 pb-4 overflow-y-auto">
        <div className="px-3 mb-6">
          <p className="text-xs font-semibold text-gray-400 dark:text-gray-500 uppercase tracking-wider">
            Navegação
          </p>
        </div>

        <nav className="flex-1 px-2 space-y-1">
          {navigation.map((item) => {
            const Icon = item.icon
            return (
              <Link
                key={item.name}
                href={item.href}
                className={`
                  group flex items-center px-3 py-2 text-sm font-medium rounded-md transition-colors
                  ${
                    isActive(item.href)
                      ? 'bg-blue-50 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400'
                      : 'text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700/50 hover:text-gray-900 dark:hover:text-gray-100'
                  }
                `}
              >
                <Icon
                  className={`
                    mr-3 h-5 w-5 flex-shrink-0
                    ${isActive(item.href) ? 'text-blue-600 dark:text-blue-400' : 'text-gray-400 dark:text-gray-500 group-hover:text-gray-500 dark:group-hover:text-gray-400'}
                  `}
                />
                {item.name}
              </Link>
            )
          })}
        </nav>

        <div className="border-t border-gray-200 dark:border-gray-700 pt-4 px-2">
          <div className="px-3 py-2 text-sm">
            <p className="font-medium text-gray-900 dark:text-gray-100">{user?.name}</p>
            <p className="text-xs text-gray-500 dark:text-gray-400">{user?.email}</p>
          </div>
          <button
            onClick={() => useAuthStore.getState().logout()}
            className="w-full group flex items-center px-3 py-2 text-sm font-medium rounded-md text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors"
          >
            <LogOut className="mr-3 h-5 w-5 flex-shrink-0 text-red-400 dark:text-red-500 group-hover:text-red-500 dark:group-hover:text-red-400" />
            Sair
          </button>
        </div>
      </div>
    </div>
  )
}
