import { MoScreen } from './index'

/** The MO module, opened on its Waves tab. */
export default function MoWavesRoute() {
  return <MoScreen start="waves" title="Molecular orbitals: waves" description="Add two waves in phase or out of phase and see where they build up or cancel." />
}
