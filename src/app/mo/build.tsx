import { MoScreen } from './index'

/** The MO module, opened on its Free build tab. */
export default function MoBuildRoute() {
  return <MoScreen start="build" title="Molecular orbitals: free build" description="Pick a molecule or ion and fill its MO diagram, with the counts updating as you go." />
}
