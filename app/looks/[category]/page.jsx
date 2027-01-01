import {notFound} from 'next/navigation';
import CatalogPage from '../../components/storefront/catalog-page';
import {lookCategory} from '@/lib/lookbook.mjs';
export const dynamic='force-dynamic';
export async function generateMetadata({params}){const c=lookCategory((await params).category);return {title:(c?.name||'Góc phối xinh')+' | Patchie'};}
export default async function Page({params,searchParams}){const category=(await params).category;if(!lookCategory(category))notFound();return <CatalogPage kind="look" category={category} searchParams={searchParams}/>;}
