import type { PageComponent } from '@/navigation'
import Measurements from './mediciones'

const Page: PageComponent = (props) => (
  <Measurements {...props} section="alimentos" />
)
export default Page
