import {mount} from 'svelte';
import ToolbarMorph from './components/lab/ToolbarMorph.svelte';

const locale = new URLSearchParams(location.search).get('lang') === 'tr' ? 'tr' : 'en';
document.documentElement.lang = locale;
mount(ToolbarMorph, {target:document.getElementById('app')!,props:{locale}});

