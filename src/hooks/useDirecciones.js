import {useState,useCallback} from 'react';
import {useFocusEffect} from '@react-navigation/native';
import {useAuth} from './AuthContext';
import {direccionesService} from '../services/direccionesService';
export function useDirecciones(){
 const {user}=useAuth();const [lista,setLista]=useState([]),[error,setError]=useState('');
 const cargar=useCallback(async()=>{try{setError('');setLista(await direccionesService.listar());}catch(e){setError(e.message);}},[user?.id]);
 useFocusEffect(useCallback(()=>{if(user)cargar();},[user?.id,cargar]));
 const guardar=async(d)=>{if(!user)throw Error('Inicia sesión.');await direccionesService.guardar(user.id,d);await cargar();};
 const quitar=async(id)=>{await direccionesService.quitar(id);await cargar();};
 return {lista,error,guardar,quitar};
}
