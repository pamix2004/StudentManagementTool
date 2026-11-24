package pawel.michon.timeManagement.core_service.util;

import java.net.DatagramSocket;
import java.net.Inet4Address;
import java.net.InetAddress;
import java.net.InetSocketAddress;
import java.net.NetworkInterface;
import java.net.SocketException;
import java.util.Enumeration;

public class NetworkUtility {

    /**
     * Returns the IPv4 address of this computer in the local network, e.g. 10.10.10.167,
     * so other devices (a phone) can reach the servers running here. Falls back to 127.0.0.1 if nothing is found.
     * */
    public static String getLocalIpAddress(){
        //connecting a UDP socket sends no packets, it only makes the OS pick the network interface
        //it would use to reach the internet, which skips docker / virtual machine interfaces
        try(DatagramSocket socket = new DatagramSocket()){
            socket.connect(new InetSocketAddress("8.8.8.8", 80));
            InetAddress address = socket.getLocalAddress();
            if(address instanceof Inet4Address && !address.isAnyLocalAddress() && !address.isLoopbackAddress()){
                return address.getHostAddress();
            }
        } catch (Exception e){
            //no default route (e.g. no internet), fall back to looking through the network interfaces
        }

        try{
            Enumeration<NetworkInterface> interfaces = NetworkInterface.getNetworkInterfaces();
            while(interfaces.hasMoreElements()){
                NetworkInterface networkInterface = interfaces.nextElement();
                if(!networkInterface.isUp() || networkInterface.isLoopback() || networkInterface.isVirtual()
                        || isContainerInterface(networkInterface.getName())){
                    continue;
                }
                Enumeration<InetAddress> addresses = networkInterface.getInetAddresses();
                while(addresses.hasMoreElements()){
                    InetAddress address = addresses.nextElement();
                    if(address instanceof Inet4Address && address.isSiteLocalAddress()){
                        return address.getHostAddress();
                    }
                }
            }
        } catch (SocketException e){
            //nothing more to try
        }

        return "127.0.0.1";
    }

    private static boolean isContainerInterface(String name){
        return name.startsWith("docker") || name.startsWith("br-") || name.startsWith("veth") || name.startsWith("virbr");
    }
}
