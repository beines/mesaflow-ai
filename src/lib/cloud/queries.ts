import { queryOptions } from '@tanstack/react-query';
import { getOperations } from './operations.functions';
export const operationsQuery=(restaurantId?:string)=>queryOptions({queryKey:['operations',restaurantId ?? 'default'],queryFn:()=>getOperations({data:restaurantId?{restaurantId}:{}}),staleTime:15000});
